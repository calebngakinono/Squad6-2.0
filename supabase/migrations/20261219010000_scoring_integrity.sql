-- Scoring integrity fixes from docs/scoring-integrity.md (2026-12-19). Replaces two functions in place;
-- no table changes and no data rewritten.
--
-- 1. Squad hopping. An athlete who leaves a squad can't ask to join a different one for 7 days. Points
--    already stay with the squad they were earned in; this stops one strong athlete boosting squad after
--    squad within a month. Going back to the same squad, being removed by the captain, or the squad
--    closing are not affected, and starting your own squad stays open (it needs 4 members to be ranked).
-- 2. Past boards. A squad's 4-member minimum for a past month or season is checked against who was in it
--    on the period's last day, and a squad that has since closed still appears in the periods it competed
--    in. Before, both used today's membership, so last month's board changed when someone left this month.

create function public.squad_switch_wait()
returns interval
language sql
immutable
set search_path = ''
as $$ select interval '7 days' $$;

comment on function public.squad_switch_wait() is
  'How long an athlete who left a squad waits before asking to join a different one (squad hopping).';

revoke all on function public.squad_switch_wait() from public, anon;
grant execute on function public.squad_switch_wait() to authenticated;

create or replace function public.request_to_join(invite_code text, note text default null)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := public.require_user();
  target uuid;
  request_id uuid;
  clean_note text := nullif(btrim(note), '');
begin
  if char_length(clean_note) > 280 then
    raise exception 'note_too_long' using errcode = 'P0001';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(uid::text, 0));

  select s.id into target
  from public.squad_invite_codes c join public.squads s on s.id = c.squad_id
  where c.code = upper(btrim(invite_code)) and s.archived_at is null;
  if target is null then
    raise exception 'invalid_invite_code' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.squad_members where user_id = uid and left_at is null) then
    raise exception 'already_in_squad' using errcode = 'P0001';
  end if;
  -- Squad hopping: after leaving a squad that carries on, another squad has to wait a week (going back to
  -- the same one doesn't). Being removed, or the squad closing, doesn't count as leaving.
  if exists (
    select 1 from public.squad_members m join public.squads s on s.id = m.squad_id
    where m.user_id = uid and m.left_reason = 'left' and m.left_at > now() - public.squad_switch_wait()
      and m.squad_id <> target and s.archived_at is null
  ) then
    raise exception 'squad_switch_wait' using errcode = 'P0001';
  end if;
  if (select count(*) from public.squad_members where squad_id = target and left_at is null) >= 6 then
    raise exception 'squad_full' using errcode = 'P0001';
  end if;
  select r.id into request_id from public.squad_join_requests r
  where r.squad_id = target and r.user_id = uid and r.status = 'pending';
  if request_id is not null then
    -- Asking twice is fine; a new note replaces the old one.
    if clean_note is not null then
      update public.squad_join_requests set note = clean_note where id = request_id;
    end if;
    return request_id;
  end if;
  if (select count(*) from public.squad_join_requests where user_id = uid and status = 'pending') >= 3 then
    raise exception 'too_many_pending_requests' using errcode = 'P0001';
  end if;

  insert into public.squad_join_requests (squad_id, user_id, note) values (target, uid, clean_note)
  returning id into request_id;
  return request_id;
end;
$$;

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
