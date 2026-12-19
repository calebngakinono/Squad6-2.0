-- Season close, championships and the Hall of Fame (v2 workstream 8, 2026-12-19). Adds one table (the frozen
-- standings of each closed season), twelve championship definitions and the job that closes seasons. No
-- existing data changes; never touches points.
--
-- How it works:
-- - A season is final 14 days after its last day (period_final_at: the review window for unusual workouts).
--   finalize_season() runs once, in one transaction: it closes any of the season's months still open, freezes
--   the season's city and national standings into season_standings, gives the championships, then sets
--   competition_periods.finalized_at. Running it again does nothing.
-- - Frozen means frozen: a closed season's city and national boards are read from season_standings, so a
--   deleted account, a late review or a squad change afterwards can't rewrite it (docs/scoring-integrity.md).
--   A deleted athlete's row is kept without them (the ranks around it don't move); someone who later hides
--   from rankings is left out when the board is read, with the gap kept.
-- - Championships: 1st, 2nd and 3rd for squads and for athletes, in each city and nationally, written into the
--   achievement tables (kind 'championship'). A place needs enough ranked competitors (criteria), and anyone
--   with a workout still waiting for review that season is not eligible: the next one moves up (the rule
--   "squads with unresolved fraud flags are not eligible" in docs/scoring-proposal.md). Ties: points, then the
--   earlier last day with points; still equal = both get the same place.
-- - The hourly job now closes months and seasons (finalize_due_periods replaces finalize_due_months).

-- 1. Frozen standings ------------------------------------------------------------------------------------
create table public.season_standings (
  id bigint generated always as identity primary key,
  period_id text not null references public.competition_periods (id),
  board text not null check (board in ('athletes', 'squads')),
  scope text not null check (scope in ('city', 'country')),
  -- The city id (as text) or the country code the board is for.
  place text not null,
  city_id bigint,
  country_code text not null,
  -- Null once the account or squad is deleted; the row stays so nobody else's rank moves.
  user_id uuid references public.profiles (id) on delete set null,
  squad_id uuid references public.squads (id) on delete set null,
  rank int not null check (rank >= 1),
  points bigint not null check (points > 0),
  last_day date not null,
  members int,
  total_ranked int not null,
  created_at timestamptz not null default now(),
  check (board = 'athletes' or user_id is null),
  check (board = 'squads' or squad_id is null)
);
create unique index season_standings_athlete on public.season_standings (period_id, scope, place, user_id) where user_id is not null;
create unique index season_standings_squad on public.season_standings (period_id, scope, place, squad_id) where squad_id is not null;
create index season_standings_board on public.season_standings (period_id, board, scope, place, rank);
comment on table public.season_standings is
  'Final city and national standings of each closed season, frozen by finalize_season(). Read through leaderboard() only.';

-- Read only through leaderboard() (which applies hiding); never written by the app.
alter table public.season_standings enable row level security;
revoke all on public.season_standings from anon, authenticated;

-- 2. Championships ---------------------------------------------------------------------------------------
insert into public.achievement_definitions (key, kind, subject, exclusive, name, description, criteria, artwork, sort) values
  ('city_champion', 'championship', 'athlete', true, 'City Champion', 'First in their city at the end of a season.',
   '{"board": "athletes", "scope": "city", "place_rank": 1, "min_competitors": 10}', 'trophy:city-1', 401),
  ('city_runner_up', 'championship', 'athlete', true, 'City Runner-up', 'Second in their city at the end of a season.',
   '{"board": "athletes", "scope": "city", "place_rank": 2, "min_competitors": 10}', 'trophy:city-2', 402),
  ('city_third', 'championship', 'athlete', true, 'City Third Place', 'Third in their city at the end of a season.',
   '{"board": "athletes", "scope": "city", "place_rank": 3, "min_competitors": 10}', 'trophy:city-3', 403),
  ('national_champion', 'championship', 'athlete', true, 'National Champion', 'First in their country at the end of a season.',
   '{"board": "athletes", "scope": "country", "place_rank": 1, "min_competitors": 25}', 'trophy:national-1', 404),
  ('national_runner_up', 'championship', 'athlete', true, 'National Runner-up', 'Second in their country at the end of a season.',
   '{"board": "athletes", "scope": "country", "place_rank": 2, "min_competitors": 25}', 'trophy:national-2', 405),
  ('national_third', 'championship', 'athlete', true, 'National Third Place', 'Third in their country at the end of a season.',
   '{"board": "athletes", "scope": "country", "place_rank": 3, "min_competitors": 25}', 'trophy:national-3', 406),
  ('squad_city_champion', 'championship', 'squad', true, 'City Champions', 'First squad in its city at the end of a season.',
   '{"board": "squads", "scope": "city", "place_rank": 1, "min_competitors": 5}', 'trophy:squad-city-1', 401),
  ('squad_city_runner_up', 'championship', 'squad', true, 'City Runners-up', 'Second squad in its city at the end of a season.',
   '{"board": "squads", "scope": "city", "place_rank": 2, "min_competitors": 5}', 'trophy:squad-city-2', 402),
  ('squad_city_third', 'championship', 'squad', true, 'City Third Place', 'Third squad in its city at the end of a season.',
   '{"board": "squads", "scope": "city", "place_rank": 3, "min_competitors": 5}', 'trophy:squad-city-3', 403),
  ('squad_national_champion', 'championship', 'squad', true, 'National Champions', 'First squad in its country at the end of a season.',
   '{"board": "squads", "scope": "country", "place_rank": 1, "min_competitors": 10}', 'trophy:squad-national-1', 404),
  ('squad_national_runner_up', 'championship', 'squad', true, 'National Runners-up', 'Second squad in its country at the end of a season.',
   '{"board": "squads", "scope": "country", "place_rank": 2, "min_competitors": 10}', 'trophy:squad-national-2', 405),
  ('squad_national_third', 'championship', 'squad', true, 'National Third Place', 'Third squad in its country at the end of a season.',
   '{"board": "squads", "scope": "country", "place_rank": 3, "min_competitors": 10}', 'trophy:squad-national-3', 406);

-- 3. Closing a season ------------------------------------------------------------------------------------
-- Closes its months, freezes its standings, gives its championships and marks it final. Returns how many
-- championships were given (0 when already final). announce: notify the winners. Errors (P0001):
-- invalid_period, period_not_over.
create function public.finalize_season(target text, announce boolean default true)
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  per public.competition_periods;
  final_at timestamptz;
  m text;
  given int := 0;
  n int;
  note record;
begin
  perform public.ensure_competition_periods();
  select * into per from public.competition_periods p where p.id = target and p.kind = 'season' for update;
  if per.id is null then
    raise exception 'invalid_period' using errcode = 'P0001';
  end if;
  if per.finalized_at is not null then
    return 0;
  end if;
  final_at := public.period_final_at(per.id);
  if now() < final_at then
    raise exception 'period_not_over' using errcode = 'P0001';
  end if;

  -- Its months first (they became final earlier).
  for m in
    select p.id from public.competition_periods p
    where p.kind = 'month' and p.finalized_at is null and p.starts_on between per.starts_on and per.ends_on
    order by p.starts_on
  loop
    perform public.finalize_month(m, announce);
  end loop;

  -- Athletes: ranked = points this season and not hidden from rankings; city on the season's last day.
  insert into public.season_standings (period_id, board, scope, place, city_id, country_code, user_id, rank, points, last_day, total_ranked)
  with totals as (
    select l.user_id, sum(l.points)::bigint as points, max(l.local_date) as last_day
    from public.points_ledger l where l.user_id is not null and l.season_id = per.id group by l.user_id
  ),
  placed as (
    select t.*, c.id as city_id, c.country_code
    from totals t
    join public.profiles pr on pr.id = t.user_id
    left join public.profile_private x on x.user_id = t.user_id
    join public.cities c on c.id = public.athlete_city_on(t.user_id, per.ends_on)
    where t.points > 0 and not coalesce(x.hide_from_rankings, false)
  )
  select per.id, 'athletes', sc.scope, case sc.scope when 'city' then a.city_id::text else a.country_code end,
         a.city_id, a.country_code, a.user_id,
         rank() over (partition by sc.scope, case sc.scope when 'city' then a.city_id::text else a.country_code end order by a.points desc),
         a.points, a.last_day,
         count(*) over (partition by sc.scope, case sc.scope when 'city' then a.city_id::text else a.country_code end)
  from placed a cross join (values ('city'), ('country')) sc(scope);

  -- Squads: ranked = points this season and 4 or more members on its last day, not closed before then.
  insert into public.season_standings (period_id, board, scope, place, city_id, country_code, squad_id, rank, points, last_day, members, total_ranked)
  with totals as (
    select l.squad_id, sum(l.points)::bigint as points, max(l.local_date) as last_day
    from public.points_ledger l where l.squad_id is not null and l.season_id = per.id group by l.squad_id
  ),
  placed as (
    select t.*, c.id as city_id, c.country_code,
           (select count(*) from public.squad_members sm where sm.squad_id = t.squad_id and sm.joined_at::date <= per.ends_on
              and (sm.left_at is null or sm.left_at::date > per.ends_on))::int as members
    from totals t
    join public.squads s on s.id = t.squad_id
    join public.cities c on c.id = public.squad_city_on(t.squad_id, per.ends_on)
    where t.points > 0 and (s.archived_at is null or s.archived_at::date > per.ends_on)
  )
  select per.id, 'squads', sc.scope, case sc.scope when 'city' then a.city_id::text else a.country_code end,
         a.city_id, a.country_code, a.squad_id,
         rank() over (partition by sc.scope, case sc.scope when 'city' then a.city_id::text else a.country_code end order by a.points desc),
         a.points, a.last_day, a.members,
         count(*) over (partition by sc.scope, case sc.scope when 'city' then a.city_id::text else a.country_code end)
  from placed a cross join (values ('city'), ('country')) sc(scope)
  where a.members >= 4;

  -- Championships, from the frozen standings.
  insert into public.athlete_achievements (user_id, definition_key, criteria_version, award_key, earned_at, period_id,
                                           scope, city_id, country_code, stats, source)
  with eligible as (
    select ss.*, c.name as city_name, c.country as country_name,
           rank() over (partition by ss.scope, ss.place order by ss.points desc, ss.last_day) as place_rank
    from public.season_standings ss
    left join public.cities c on c.id = ss.city_id
    where ss.period_id = per.id and ss.board = 'athletes' and ss.user_id is not null
      and not exists (select 1 from public.workout_sessions s join public.workout_scores ws on ws.session_id = s.id
                      where s.user_id = ss.user_id and ws.status = 'needs_review'
                        and s.local_date between per.starts_on and per.ends_on)
  ),
  placed as (select e.*, count(*) over (partition by e.scope, e.place, e.place_rank)::int as sharing from eligible e)
  select e.user_id, d.key, d.criteria_version, d.key || ':' || per.id || ':' || e.place || ':' || e.user_id,
         final_at, per.id, e.scope, e.city_id, e.country_code,
         jsonb_strip_nulls(jsonb_build_object(
           'place', case e.scope when 'city' then e.city_name else e.country_name end,
           'points', e.points, 'competitors', e.total_ranked, 'co_winners', nullif(e.sharing, 1))),
         jsonb_build_object('finalized', per.id)
  from placed e
  join public.achievement_definitions d
    on d.active and d.kind = 'championship' and d.subject = 'athlete'
   and d.criteria ->> 'scope' = e.scope and (d.criteria ->> 'place_rank')::int = e.place_rank
   and e.total_ranked >= coalesce((d.criteria ->> 'min_competitors')::int, 1)
  on conflict (award_key) do nothing;
  get diagnostics n = row_count;
  given := given + n;

  insert into public.squad_achievements (squad_id, definition_key, criteria_version, award_key, earned_at, period_id,
                                         scope, city_id, country_code, stats, source)
  with eligible as (
    select ss.*, c.name as city_name, c.country as country_name,
           rank() over (partition by ss.scope, ss.place order by ss.points desc, ss.last_day) as place_rank
    from public.season_standings ss
    left join public.cities c on c.id = ss.city_id
    where ss.period_id = per.id and ss.board = 'squads' and ss.squad_id is not null
      and not exists (select 1 from public.workout_sessions s join public.workout_scores ws on ws.session_id = s.id
                      where s.squad_id = ss.squad_id and ws.status = 'needs_review'
                        and s.local_date between per.starts_on and per.ends_on)
  ),
  placed as (select e.*, count(*) over (partition by e.scope, e.place, e.place_rank)::int as sharing from eligible e)
  select e.squad_id, d.key, d.criteria_version, d.key || ':' || per.id || ':' || e.place || ':' || e.squad_id,
         final_at, per.id, e.scope, e.city_id, e.country_code,
         jsonb_strip_nulls(jsonb_build_object(
           'place', case e.scope when 'city' then e.city_name else e.country_name end,
           'points', e.points, 'members', e.members, 'competitors', e.total_ranked, 'co_winners', nullif(e.sharing, 1))),
         jsonb_build_object('finalized', per.id)
  from placed e
  join public.achievement_definitions d
    on d.active and d.kind = 'championship' and d.subject = 'squad'
   and d.criteria ->> 'scope' = e.scope and (d.criteria ->> 'place_rank')::int = e.place_rank
   and e.total_ranked >= coalesce((d.criteria ->> 'min_competitors')::int, 1)
  on conflict (award_key) do nothing;
  get diagnostics n = row_count;
  given := given + n;

  update public.competition_periods set finalized_at = now() where id = per.id;

  if announce then
    for note in
      select aa.user_id as who, aa.id, d.name, aa.stats ->> 'place' as place, '' as link
      from public.athlete_achievements aa join public.achievement_definitions d on d.key = aa.definition_key
      where aa.period_id = per.id and d.kind = 'championship' and aa.created_at = now()
      union all
      select sm.user_id, sa.id, d.name || ' · ' || s.name, sa.stats ->> 'place', '?kind=squad'
      from public.squad_achievements sa join public.achievement_definitions d on d.key = sa.definition_key
      join public.squads s on s.id = sa.squad_id
      join public.squad_members sm on sm.squad_id = sa.squad_id and sm.left_at is null
      where sa.period_id = per.id and d.kind = 'championship' and sa.created_at = now()
    loop
      perform public.enqueue_notification(note.who, 'awards', note.name,
        public.period_name(per.id) || coalesce(' · ' || note.place, '') || '. It''s in your trophy cabinet.',
        '/achievement/' || note.id || note.link, 'award:' || note.id || ':' || note.who);
    end loop;
  end if;
  return given;
end;
$$;

-- Closes every month and season that is due, in the order they became final (a season's months first).
-- Safe to run any number of times. Returns how many periods were closed. Replaces finalize_due_months().
create function public.finalize_due_periods()
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  p record;
  closed int := 0;
begin
  perform public.ensure_competition_periods();
  for p in
    select cp.id, cp.kind, public.period_final_at(cp.id) as final_at from public.competition_periods cp
    where cp.finalized_at is null and public.period_final_at(cp.id) <= now()
    order by public.period_final_at(cp.id), cp.kind
  loop
    -- Skip a month its season already closed in this run.
    continue when (select cp.finalized_at from public.competition_periods cp where cp.id = p.id) is not null;
    -- Winners of a period that closed long ago (the first run on a database with old data) aren't notified.
    if p.kind = 'month' then
      perform public.finalize_month(p.id, now() < p.final_at + interval '7 days');
    else
      perform public.finalize_season(p.id, now() < p.final_at + interval '7 days');
    end if;
    closed := closed + 1;
  end loop;
  return closed;
end;
$$;

revoke all on function public.finalize_season(text, boolean), public.finalize_due_periods() from public, anon, authenticated;

select cron.unschedule('squadsix-finalize-months');
drop function public.finalize_due_months();
select cron.schedule('squadsix-finalize-periods', '17 * * * *', $$select public.finalize_due_periods();$$);

-- 4. Boards: a closed season reads its frozen standings --------------------------------------------------
-- Same as before, plus: a closed season's city and national boards come from season_standings. (My Squad
-- boards and every other period are computed as before.)
create or replace function public.leaderboard(board text, scope text, period text default 'this_season',
                                   page int default 0, page_size int default 50)
returns table (rank bigint, subject_id uuid, name text, avatar_path text, city text, country text, points bigint,
               members int, is_ranked boolean, is_me boolean, previous_rank bigint, points_to_next bigint,
               total_ranked int, period_id text, period_name text, period_kind text)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  uid uuid := public.require_user_uid();
  today date := public.local_today(uid);
  p record;
  mine uuid;
  home bigint;
  home_country text;
  size int := least(greatest(coalesce(page_size, 50), 1), 100);
  first_row int := greatest(coalesce(page, 0), 0) * least(greatest(coalesce(page_size, 50), 1), 100);
  live boolean;
  me uuid;
begin
  if board is null or board not in ('athletes', 'squads') then
    raise exception 'invalid_board' using errcode = 'P0001';
  end if;
  if scope is null or scope not in ('squad', 'city', 'country') or (board = 'squads' and scope = 'squad') then
    raise exception 'invalid_scope' using errcode = 'P0001';
  end if;
  select * into p from public.resolve_period(period, today);
  -- Movement only means something while the competition is running today.
  live := p.kind = 'all_time' or today between p.starts_on and p.ends_on;

  select m.squad_id into mine from public.squad_members m where m.user_id = uid and m.left_at is null;
  if scope = 'squad' and mine is null then
    raise exception 'no_squad' using errcode = 'P0001';
  end if;
  home := case when board = 'squads' and mine is not null then public.squad_city_on(mine, p.ref_date)
               else public.athlete_city_on(uid, p.ref_date) end;
  select c.country_code into home_country from public.cities c where c.id = home;

  -- A closed season: its frozen standings. Ranks are as they were; deleted accounts are left out, and so is
  -- anyone who has since chosen to hide from rankings (the gap stays). There is no movement after the end.
  if p.kind = 'season' and leaderboard.scope <> 'squad'
     and exists (select 1 from public.competition_periods cp where cp.id = p.id and cp.finalized_at is not null) then
    me := case leaderboard.board when 'athletes' then uid else mine end;
    return query
    with snap as (
      select ss.rank as r, coalesce(ss.user_id, ss.squad_id) as sid, ss.points as pts, ss.members as mem, ss.city_id as cid,
             ss.total_ranked as total, row_number() over (order by ss.rank, ss.last_day, ss.id) as pos
      from public.season_standings ss
      left join public.profile_private pp on pp.user_id = ss.user_id
      where ss.period_id = p.id and ss.board = leaderboard.board and ss.scope = leaderboard.scope
        and ss.place = case leaderboard.scope when 'city' then home::text else home_country end
        and coalesce(ss.user_id, ss.squad_id) is not null
        and (ss.user_id is null or ss.user_id = uid or not coalesce(pp.hide_from_rankings, false))
    ),
    me_row as (select s.pos from snap s where s.sid = me)
    select s.r::bigint, s.sid,
           case leaderboard.board when 'athletes' then pr.display_name else sq.name end,
           case leaderboard.board when 'athletes' then pr.avatar_path else sq.photo_path end,
           c.name, c.country, s.pts, s.mem, true, s.sid is not distinct from me, null::bigint,
           case when s.sid = me then (select min(x.pts) - s.pts + 1 from snap x where x.pts > s.pts) end,
           s.total, p.id, p.name, p.kind
    from snap s
    left join public.profiles pr on leaderboard.board = 'athletes' and pr.id = s.sid
    left join public.squads sq on leaderboard.board = 'squads' and sq.id = s.sid
    left join public.cities c on c.id = s.cid
    where s.pos > first_row and s.pos <= first_row + size
       or s.sid is not distinct from me
       or exists (select 1 from me_row m where abs(m.pos - s.pos) <= 2)
    order by s.pos;
    return;
  end if;

  if board = 'athletes' then
    return query
    with totals as (
      select l.user_id as id, sum(l.points)::bigint as points,
             coalesce(sum(l.points) filter (where l.local_date < today), 0)::bigint as before_today,
             max(l.local_date) as last_day
      from public.points_ledger l
      where l.user_id is not null
        and (p.id is null or (case p.kind when 'month' then l.month_id else l.season_id end) = p.id)
      group by l.user_id
    ),
    candidates as (
      select t.id from totals t where t.points > 0
      union select uid
      union select m.user_id from public.squad_members m where scope = 'squad' and m.squad_id = mine and m.left_at is null
    ),
    people as (
      select pr.id, pr.display_name, pr.avatar_path, public.athlete_city_on(pr.id, p.ref_date) as city_id,
             coalesce(t.points, 0) as points, coalesce(t.before_today, 0) as before_today, t.last_day,
             coalesce(pp.hide_from_rankings, false) as hidden
      from candidates cd
      join public.profiles pr on pr.id = cd.id
      left join public.profile_private pp on pp.user_id = pr.id
      left join totals t on t.id = pr.id
    ),
    in_board as (
      select a.*, c.name as city_name, c.country
      from people a
      left join public.cities c on c.id = a.city_id
      where (a.id = uid or not a.hidden)
        and case scope
              when 'squad' then exists (select 1 from public.squad_members m
                                         where m.squad_id = mine and m.user_id = a.id and m.left_at is null)
              when 'city' then home is not null and a.city_id = home
              else home_country is not null and c.country_code = home_country end
    ),
    ranked as (
      select b.*, (b.points > 0 and not b.hidden) as ranked_row,
             case when b.points > 0 and not b.hidden
                  then rank() over (partition by b.points > 0 and not b.hidden order by b.points desc) end as r,
             case when live and b.before_today > 0 and not b.hidden
                  then rank() over (partition by b.before_today > 0 and not b.hidden order by b.before_today desc) end as r_before,
             row_number() over (order by (b.points > 0 and not b.hidden) desc, b.points desc, b.last_day nulls last, b.display_name, b.id) as pos
      from in_board b
    ),
    me as (select r.pos, r.points from ranked r where r.id = uid)
    select r.r, r.id, r.display_name, r.avatar_path, r.city_name, r.country, r.points, null::int, r.ranked_row,
           r.id = uid, r.r_before,
           case when r.id = uid then (select min(x.points) - r.points + 1 from ranked x where x.ranked_row and x.points > r.points) end,
           (select count(*)::int from ranked x where x.ranked_row), p.id, p.name, p.kind
    from ranked r
    where r.pos > first_row and r.pos <= first_row + size
       or r.id = uid
       or (r.ranked_row and exists (select 1 from me where abs(me.pos - r.pos) <= 2))
    order by r.pos;
  else
    return query
    with totals as (
      select l.squad_id as id, sum(l.points)::bigint as points,
             coalesce(sum(l.points) filter (where l.local_date < today), 0)::bigint as before_today,
             max(l.local_date) as last_day
      from public.points_ledger l
      where l.squad_id is not null
        and (p.id is null or (case p.kind when 'month' then l.month_id else l.season_id end) = p.id)
      group by l.squad_id
    ),
    -- Members on the period's last day (today while it runs): a squad's place in a past month or season
    -- doesn't change because someone joined or left afterwards.
    sizes as (
      select m.squad_id, count(*)::int as members from public.squad_members m
      where m.joined_at::date <= p.ref_date and (m.left_at is null or m.left_at::date > p.ref_date)
      group by m.squad_id
    ),
    squads_in as (
      select s.id, s.name, s.photo_path, public.squad_city_on(s.id, p.ref_date) as city_id,
             coalesce(t.points, 0) as points, coalesce(t.before_today, 0) as before_today, t.last_day,
             coalesce(z.members, 0) as members
      from public.squads s
      left join totals t on t.id = s.id
      left join sizes z on z.squad_id = s.id
      -- A squad that has since closed still appears in the periods it competed in.
      where (s.archived_at is null or s.archived_at::date > p.ref_date) and (coalesce(t.points, 0) > 0 or s.id = mine)
    ),
    in_board as (
      select a.*, c.name as city_name, c.country
      from squads_in a
      left join public.cities c on c.id = a.city_id
      where case scope when 'city' then home is not null and a.city_id = home
                       else home_country is not null and c.country_code = home_country end
    ),
    ranked as (
      select b.*, (b.points > 0 and b.members >= 4) as ranked_row,
             case when b.points > 0 and b.members >= 4
                  then rank() over (partition by b.points > 0 and b.members >= 4 order by b.points desc) end as r,
             case when live and b.before_today > 0 and b.members >= 4
                  then rank() over (partition by b.before_today > 0 and b.members >= 4 order by b.before_today desc) end as r_before,
             row_number() over (order by (b.points > 0 and b.members >= 4) desc, b.points desc, b.last_day nulls last, b.name, b.id) as pos
      from in_board b
    ),
    me as (select r.pos from ranked r where r.id = mine)
    select r.r, r.id, r.name, r.photo_path, r.city_name, r.country, r.points, r.members, r.ranked_row,
           r.id is not distinct from mine, r.r_before,
           case when r.id = mine then (select min(x.points) - r.points + 1 from ranked x where x.ranked_row and x.points > r.points) end,
           (select count(*)::int from ranked x where x.ranked_row), p.id, p.name, p.kind
    from ranked r
    where r.pos > first_row and r.pos <= first_row + size
       or r.id is not distinct from mine
       or (r.ranked_row and exists (select 1 from me where abs(me.pos - r.pos) <= 2))
    order by r.pos;
  end if;
end;
$$;



-- 5. Hall of Fame ----------------------------------------------------------------------------------------
-- Every season's champions (1st to 3rd, squads and athletes) in my city or my country, newest season first.
-- Athletes who hide their achievements are left out. Errors (P0001): invalid_scope.
create function public.hall_of_fame(scope text)
returns table (period_id text, period_name text, board text, place_rank int, subject_id uuid, name text,
               avatar_path text, points bigint, place text)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  uid uuid := public.require_user_uid();
  home bigint := public.athlete_city_on(uid, public.local_today(uid));
  home_country text;
begin
  if hall_of_fame.scope is null or hall_of_fame.scope not in ('city', 'country') then
    raise exception 'invalid_scope' using errcode = 'P0001';
  end if;
  select c.country_code into home_country from public.cities c where c.id = home;
  if home is null then
    return;
  end if;
  return query
  select h.pid, public.period_name(h.pid), h.board, h.pr, h.sid, h.nm, h.av, h.pts, h.pl
  from (
    select a.period_id as pid, 'athletes'::text as board, (d.criteria ->> 'place_rank')::int as pr, a.user_id as sid,
           p.display_name as nm, p.avatar_path as av, (a.stats ->> 'points')::bigint as pts, a.stats ->> 'place' as pl
    from public.athlete_achievements a
    join public.achievement_definitions d on d.key = a.definition_key and d.kind = 'championship'
    join public.profiles p on p.id = a.user_id
    where a.revoked_at is null and a.scope = hall_of_fame.scope
      and case hall_of_fame.scope when 'city' then a.city_id = home else a.country_code = home_country end
      and public.achievements_visible(a.user_id)
    union all
    select a.period_id, 'squads', (d.criteria ->> 'place_rank')::int, a.squad_id, s.name, s.photo_path,
           (a.stats ->> 'points')::bigint, a.stats ->> 'place'
    from public.squad_achievements a
    join public.achievement_definitions d on d.key = a.definition_key and d.kind = 'championship'
    join public.squads s on s.id = a.squad_id
    where a.revoked_at is null and a.scope = hall_of_fame.scope
      and case hall_of_fame.scope when 'city' then a.city_id = home else a.country_code = home_country end
  ) h
  join public.competition_periods cp on cp.id = h.pid
  order by cp.starts_on desc, h.board desc, h.pr, h.pts desc;
end;
$$;

revoke all on function public.hall_of_fame(text) from public, anon;
grant execute on function public.hall_of_fame(text) to authenticated;
