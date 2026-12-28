-- destructive-ok: the only DELETE runs inside set_squad_home_city(), removing the captain's own pending next-season
-- plan when they cancel it (unchanged behaviour). This migration removes no existing data when it runs.
-- Four seasons, part 2 (Caleb, 2026-12-17): boards, cities and progress switch from the calendar year to the
-- monthly and seasonal competitions defined in 20261217020000_four_seasons.sql.
--
-- 1. Home cities are kept per season (from the first day of a season) instead of per calendar year.
--    Same rules as before, now at season boundaries: a squad's new home city starts next season; an athlete's
--    new city counts this season until they have points this season, then from next season.
-- 2. leaderboard(): athletes or squads × My Squad / My City / National × this month, last month, this season,
--    all time or any past month or season. Pages, my own row, the rows around me, my rank yesterday and the
--    points I need to pass the next one. No world or state boards.
-- 3. Season figures on profiles, squad pages, join requests, the progress card and Fuel follow the new seasons.
--
-- The old year-based functions (squad_standings, athlete_standings, my_progress, my_fuel, squad_city_for,
-- athlete_city_for) are kept unchanged for app builds that are already installed.

-- 1. Home cities per season ---------------------------------------------------------------------------

-- Today's date in a person's home time zone.
create function public.local_today(target_user uuid)
returns date
language sql
stable
security definer
set search_path = ''
as $$
  select (now() at time zone coalesce(
    (select pp.home_timezone from public.profile_private pp where pp.user_id = target_user), 'UTC'))::date;
$$;

alter table public.squad_home_cities add column from_date date;
alter table public.athlete_home_cities add column from_date date;

-- Existing rows: the first season (2026) applies from the start; a change planned for a later calendar year now
-- starts with the season after the one in which it was made (it was always "from next season").
update public.squad_home_cities
   set from_date = case when from_season <= 2026 then date '2025-12-01'
                        else public.season_end_of((set_at at time zone 'UTC')::date) + 1 end;
update public.athlete_home_cities
   set from_date = case when from_season <= 2026 then date '2025-12-01'
                        else public.season_end_of((set_at at time zone 'UTC')::date) + 1 end;

alter table public.squad_home_cities alter column from_date set not null,
  add constraint squad_home_cities_from_season_start check (from_date = public.season_start_of(from_date));
alter table public.athlete_home_cities alter column from_date set not null,
  add constraint athlete_home_cities_from_season_start check (from_date = public.season_start_of(from_date));

-- Key by season start. from_season stays as the season's year, for installed app builds.
alter table public.squad_home_cities drop constraint squad_home_cities_pkey;
alter table public.squad_home_cities add constraint squad_home_cities_pkey primary key (squad_id, from_date);
alter table public.athlete_home_cities drop constraint athlete_home_cities_pkey;
alter table public.athlete_home_cities add constraint athlete_home_cities_pkey primary key (user_id, from_date);

comment on column public.squad_home_cities.from_date is 'First day of the season from which this home city applies.';
comment on column public.athlete_home_cities.from_date is 'First day of the season from which this city applies.';
comment on column public.squad_home_cities.from_season is 'Legacy: year of the season in from_date.';
comment on column public.athlete_home_cities.from_season is 'Legacy: year of the season in from_date.';

-- A squad's home city on a date (the city of the season containing it).
create function public.squad_city_on(target uuid, on_date date)
returns bigint
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select h.city_id from public.squad_home_cities h
      where h.squad_id = target and h.from_date <= on_date
      order by h.from_date desc limit 1),
    (select s.city_id from public.squads s where s.id = target));
$$;

-- An athlete's competitive city on a date.
create function public.athlete_city_on(target uuid, on_date date)
returns bigint
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select h.city_id from public.athlete_home_cities h
      where h.user_id = target and h.from_date <= on_date
      order by h.from_date desc limit 1),
    (select p.city_id from public.profiles p where p.id = target));
$$;

-- An athlete's new city counts this season until they have points this season; after that, from next season.
create or replace function public.record_athlete_home_city()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  today date;
  effective date;
begin
  if new.city_id is null or (tg_op = 'UPDATE' and new.city_id is not distinct from old.city_id) then
    return null;
  end if;
  today := public.local_today(new.id);
  effective := case when exists (select 1 from public.points_ledger l
                                  where l.user_id = new.id and l.season_id = public.season_id_of(today))
                    then public.season_end_of(today) + 1 else public.season_start_of(today) end;
  insert into public.athlete_home_cities (user_id, from_season, from_date, city_id)
  values (new.id, public.season_year_of(effective), effective, new.city_id)
  on conflict (user_id, from_date) do update set city_id = excluded.city_id, set_at = now();
  return null;
end;
$$;

-- Captain only: the squad's home city from next season. Choosing the current home city cancels a plan.
-- Same signature as before (installed builds call it); from_season is the next season's year.
-- Errors (P0001): not_captain, city_required.
create or replace function public.set_squad_home_city(new_city bigint)
returns table (city text, from_season int)
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := public.require_user_uid();
  squad uuid;
  today date := public.local_today(uid);
  next_start date := public.season_end_of(public.local_today(uid)) + 1;
begin
  select m.squad_id into squad from public.squad_members m
    where m.user_id = uid and m.left_at is null and m.role = 'captain';
  if squad is null then
    raise exception 'not_captain' using errcode = 'P0001';
  end if;
  if not exists (select 1 from public.cities c where c.id = new_city) then
    raise exception 'city_required' using errcode = 'P0001';
  end if;

  if new_city = public.squad_city_on(squad, today) then
    -- destructive-ok-in-function: removes only this squad's own pending plan for next season.
    delete from public.squad_home_cities h where h.squad_id = squad and h.from_date = next_start;
    return;
  end if;
  insert into public.squad_home_cities (squad_id, from_season, from_date, city_id, set_by)
  values (squad, public.season_year_of(next_start), next_start, new_city, uid)
  on conflict on constraint squad_home_cities_pkey do update set city_id = excluded.city_id, set_by = excluded.set_by, set_at = now();
  return query select public.city_label(new_city), public.season_year_of(next_start);
end;
$$;

-- My squad's home city now, and a planned change if there is one (members only; empty without a squad).
-- Recreated with the date and name of the season the plan starts (extra columns; old ones unchanged).
drop function public.my_squad_home_city();
create function public.my_squad_home_city()
returns table (city text, city_id bigint, next_city text, next_city_id bigint, next_from_season int,
               next_from_date date, next_season_name text)
language sql
stable
security definer
set search_path = ''
as $$
  with mine as (
    select m.squad_id, public.local_today(m.user_id) as today
    from public.squad_members m
    where m.user_id = public.require_user_uid() and m.left_at is null
  ),
  planned as (
    select h.* from public.squad_home_cities h, mine
    where h.squad_id = mine.squad_id and h.from_date > mine.today
    order by h.from_date limit 1
  )
  select public.city_label(public.squad_city_on(mine.squad_id, mine.today)),
         public.squad_city_on(mine.squad_id, mine.today),
         (select public.city_label(p.city_id) from planned p),
         (select p.city_id from planned p),
         (select p.from_season from planned p),
         (select p.from_date from planned p),
         (select public.period_name(public.season_id_of(p.from_date)) from planned p)
  from mine;
$$;
revoke all on function public.my_squad_home_city() from public, anon;
grant execute on function public.my_squad_home_city() to authenticated;

-- Where my boards are centred today (season city), for the board headers.
create or replace function public.my_standings_place()
returns table (city_id bigint, city text, country_code text, country text)
language sql
stable
security definer
set search_path = ''
as $$
  select c.id, c.name, c.country_code, c.country
  from public.cities c
  where c.id = coalesce(
    (select public.squad_city_on(m.squad_id, public.local_today(m.user_id)) from public.squad_members m
      where m.user_id = public.require_user_uid() and m.left_at is null),
    (select p.city_id from public.profiles p where p.id = public.require_user_uid()));
$$;

create or replace function public.my_athlete_place()
returns table (city_id bigint, city text, country_code text, country text)
language sql
stable
security definer
set search_path = ''
as $$
  select c.id, c.name, c.country_code, c.country
  from public.cities c
  where c.id = public.athlete_city_on(public.require_user_uid(), public.local_today(public.require_user_uid()));
$$;

-- 2. Leaderboards ------------------------------------------------------------------------------------------

-- Which competition a board shows. period: this_month | last_month | this_season | all_time | a month or
-- season id ('2026-11', '2027-winter'). Returns the id (null for all time), its kind, name, bounds and the
-- reference date used for cities (the last day so far). Errors (P0001): invalid_period.
create function public.resolve_period(period text, today date)
returns table (id text, kind text, name text, starts_on date, ends_on date, ref_date date)
language plpgsql
stable
set search_path = ''
as $$
declare
  pid text;
  b record;
begin
  pid := case coalesce(period, 'this_season')
           when 'this_month' then public.month_id_of(today)
           when 'last_month' then public.month_id_of((date_trunc('month', today) - interval '1 day')::date)
           when 'this_season' then public.season_id_of(today)
           when 'all_time' then null
           else period end;
  if pid is null then
    return query select null::text, 'all_time'::text, 'All time'::text, null::date, null::date, today;
    return;
  end if;
  select * into b from public.period_bounds(pid);
  return query select pid, b.kind, public.period_name(pid), b.starts_on, b.ends_on, least(b.ends_on, today);
end;
$$;

-- board: athletes | squads. scope: squad (athletes in my squad) | city | country.
-- Rows: the requested page of the ranking, plus my own row and the two rows either side of me.
--   rank           shared on equal points (null = not ranked: no points yet, hidden, or a squad under 4 members)
--   previous_rank  rank at the end of yesterday, for movement (null when the period isn't running today)
--   points_to_next points I need to pass the row ranked just above me (only on my row)
--   total_ranked   how many hold a rank on this board (for paging)
-- Order within equal points: whoever reached the total first (earlier last scoring day), then name.
-- Errors (P0001): invalid_board, invalid_scope, invalid_period, no_squad (athletes in my squad without one).
create function public.leaderboard(board text, scope text, period text default 'this_season',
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
    sizes as (
      select m.squad_id, count(*)::int as members from public.squad_members m where m.left_at is null group by m.squad_id
    ),
    squads_in as (
      select s.id, s.name, s.photo_path, public.squad_city_on(s.id, p.ref_date) as city_id,
             coalesce(t.points, 0) as points, coalesce(t.before_today, 0) as before_today, t.last_day,
             coalesce(z.members, 0) as members
      from public.squads s
      left join totals t on t.id = s.id
      left join sizes z on z.squad_id = s.id
      where s.archived_at is null and (coalesce(t.points, 0) > 0 or s.id = mine)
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

revoke all on function public.resolve_period(text, date) from public, anon, authenticated;
revoke all on function public.leaderboard(text, text, text, int, int) from public, anon;
grant execute on function public.leaderboard(text, text, text, int, int) to authenticated;
revoke all on function public.local_today(uuid), public.squad_city_on(uuid, date), public.athlete_city_on(uuid, date)
  from public, anon, authenticated;

-- 3. Season figures elsewhere ----------------------------------------------------------------------------

-- Progress for any period (or all time with null): the period's points and workouts, lifetime points, and the
-- weekly-goal streaks of my_progress (which is kept, unchanged, for installed builds).
create function public.my_progress_in(period text default 'this_season')
returns table (period_id text, period_name text, starts_on date, ends_on date, period_points bigint,
               period_workouts int, counted_workouts int, lifetime_points bigint, all_time_workouts int,
               weekly_goal int, weeks jsonb, goal_streak int, best_streak int)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  uid uuid := public.require_user_uid();
  p record;
  base record;
begin
  select * into p from public.resolve_period(period, public.local_today(uid));
  -- Streaks and weeks are the same as my_progress (they don't depend on the period).
  select * into base from public.my_progress(extract(year from public.local_today(uid))::int);
  return query
  select p.id, p.name, p.starts_on, p.ends_on,
    (select coalesce(sum(l.points), 0)::bigint from public.points_ledger l
      where l.user_id = uid and (p.id is null or (case p.kind when 'month' then l.month_id else l.season_id end) = p.id)),
    (select count(*)::int from public.workout_sessions s
      where s.user_id = uid and s.state in ('submitted', 'accepted', 'needs_review')
        and (p.id is null or s.local_date between p.starts_on and p.ends_on)),
    (select count(*)::int from public.workout_sessions s join public.workout_scores ws on ws.session_id = s.id
      where s.user_id = uid and ws.status = 'accepted' and (p.id is null or s.local_date between p.starts_on and p.ends_on)),
    (select coalesce(sum(l.points), 0)::bigint from public.points_ledger l where l.user_id = uid),
    base.all_time_workouts, base.weekly_goal, base.weeks, base.goal_streak, base.best_streak;
end;
$$;
revoke all on function public.my_progress_in(text) from public, anon;
grant execute on function public.my_progress_in(text) to authenticated;

-- Fuel XP for a period (the Nutrition tab's "this season"). Same rules as my_fuel.
create function public.my_fuel_in(period text default 'this_season')
returns table (week_start date, days int, xp int)
language sql
stable
security definer
set search_path = ''
as $$
  with p as (select * from public.resolve_period(period, public.local_today(public.require_user_uid()))),
  counted as (
    select m.local_date
    from public.meals m, p
    where m.user_id = public.require_user_uid()
      and m.deleted_at is null
      and (p.id is null or m.local_date between p.starts_on and p.ends_on)
      and m.created_at < (m.local_date + 2)::timestamp at time zone 'UTC'
      and exists (select 1 from public.meal_items i where i.meal_id = m.id)
    group by m.local_date
    having count(*) >= 2 and max(m.eaten_at) - min(m.eaten_at) >= interval '2 hours'
  )
  select date_trunc('week', c.local_date)::date, least(count(*), 5)::int, (least(count(*), 5) * 10)::int
  from counted c group by 1 order by 1;
$$;
revoke all on function public.my_fuel_in(text) from public, anon;
grant execute on function public.my_fuel_in(text) to authenticated;

-- Profiles and squad pages: "points this season" is the current competition season (it used the UTC year).
create or replace function public.social_profile(target uuid)
returns table (id uuid, display_name text, avatar_path text, city text, joined_at timestamptz, posts int,
               followers int, following int, i_follow boolean, season_points bigint, squad_id uuid, squad_name text,
               i_blocked boolean, is_me boolean)
language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
declare
  uid uuid := public.require_user_uid();
begin
  if not exists (select 1 from public.profiles pr where pr.id = target)
     or exists (select 1 from public.user_blocks b where b.blocker_id = target and b.blocked_id = uid) then
    raise exception 'profile_not_found' using errcode = 'P0001';
  end if;
  return query
    select pr.id, pr.display_name, pr.avatar_path, c.name, pr.created_at,
           (select count(*)::int from public.social_posts p where p.author_id = target and public.social_can_see(p, uid)),
           (select count(*)::int from public.user_follows f where f.followed_id = target),
           (select count(*)::int from public.user_follows f where f.follower_id = target)
             + (select count(*)::int from public.squad_follows f where f.follower_id = target),
           exists (select 1 from public.user_follows f where f.follower_id = uid and f.followed_id = target),
           case when shown then (select coalesce(sum(l.points), 0)::bigint from public.points_ledger l
                                 where l.user_id = target and l.season_id = public.season_id_of(public.local_today(target))) end,
           case when shown then sq.id end,
           case when shown then sq.name end,
           exists (select 1 from public.user_blocks b where b.blocker_id = uid and b.blocked_id = target),
           target = uid
    from public.profiles pr
    left join public.cities c on c.id = pr.city_id
    cross join lateral (select target = uid or not coalesce(
      (select pp.hide_from_rankings from public.profile_private pp where pp.user_id = target), false) as shown) v
    left join lateral (select s.id, s.name from public.squad_members m join public.squads s on s.id = m.squad_id
                       where m.user_id = target and m.left_at is null and s.archived_at is null limit 1) sq on true
    where pr.id = target;
end;
$$;

create or replace function public.social_squad(target uuid)
returns table (id uuid, name text, city text, description text, members int, season_points bigint,
               followers int, i_follow boolean, is_mine boolean)
language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
declare
  uid uuid := public.require_user_uid();
begin
  if not exists (select 1 from public.squads s where s.id = target and s.archived_at is null) then
    raise exception 'squad_not_found' using errcode = 'P0001';
  end if;
  return query
    select s.id, s.name, s.city, s.description,
           (select count(*)::int from public.squad_members m where m.squad_id = target and m.left_at is null),
           (select coalesce(sum(l.points), 0)::bigint from public.points_ledger l
             where l.squad_id = target and l.season_id = public.season_id_of(public.local_today(uid))),
           (select count(*)::int from public.squad_follows f where f.squad_id = target),
           exists (select 1 from public.squad_follows f where f.follower_id = uid and f.squad_id = target),
           public.is_current_member(target, uid)
    from public.squads s where s.id = target;
end;
$$;

-- Captains see the requester's current-season workouts and points (was the calendar year). Recreated to add
-- the season's id and name; `season` stays as the season's year for installed builds.
drop function public.squad_join_request_details(uuid);
create function public.squad_join_request_details(target_squad uuid)
returns table (
  request_id uuid,
  user_id uuid,
  display_name text,
  note text,
  requested_at timestamptz,
  city text,
  country text,
  member_since timestamptz,
  season int,
  season_workouts int,
  season_points bigint,
  season_id text,
  season_name text
)
language sql
stable
security definer
set search_path = ''
as $$
  with req as (
    select r.id, r.user_id, r.note, r.created_at, public.season_id_of(public.local_today(r.user_id)) as sid
    from public.squad_join_requests r
    where r.squad_id = target_squad and r.status = 'pending' and public.is_squad_captain(target_squad)
  )
  select req.id, req.user_id, p.display_name, req.note, req.created_at, c.name, c.country, p.created_at,
         split_part(req.sid, '-', 1)::int,
         (select count(*)::int
            from public.workout_sessions w join public.workout_scores ws on ws.session_id = w.id
           where w.user_id = req.user_id and ws.status = 'accepted' and public.season_id_of(w.local_date) = req.sid),
         (select coalesce(sum(l.points), 0)::bigint
            from public.points_ledger l where l.user_id = req.user_id and l.season_id = req.sid),
         req.sid, public.period_name(req.sid)
  from req
  join public.profiles p on p.id = req.user_id
  left join public.cities c on c.id = p.city_id
  order by req.created_at
$$;
revoke all on function public.squad_join_request_details(uuid) from public, anon;
grant execute on function public.squad_join_request_details(uuid) to authenticated;
