-- Season recaps, week by week (2026-12-26, v2 redesign phase 10). The app draws a season as a range of mountains: one for
-- every week with a workout, as high as it has workouts. season_recap and squad_season_recap therefore also return by_week:
-- the accepted workouts of each week (Monday to Sunday) the season touches, from its first to its last, or to this week
-- while it runs. A week without a workout is 0, and days outside the season don't count. A squad's weeks are its totals,
-- like everything in its recap: never a member's own number.
-- The result gets a new column, so both functions are created again. Everything else is as it was in
-- 20261219110000_recap_national_titles.sql. The app shows the awards themselves now; titles stays for older versions.

drop function public.season_recap(text);
drop function public.squad_season_recap(text);

-- My season. Ranks are null without a city or without points.
create function public.season_recap(period text default 'this_season')
returns table (period_id text, period_name text, status text, points bigint, workouts int, active_days int,
               active_minutes int, weeks_active int, best_week int, top_activity text, top_activity_name text,
               city text, city_rank bigint, city_ranked int, country text, country_rank bigint, country_ranked int,
               titles text[], by_week int[])
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  uid uuid := public.require_user_uid();
  today date := public.local_today(uid);
  pid text := public.recap_season_id(period, today);
  b record;
  c record;
  n record;
begin
  select * into b from public.period_bounds(pid);
  select * into c from public.leaderboard('athletes', 'city', pid) l where l.is_me;
  select * into n from public.leaderboard('athletes', 'country', pid) l where l.is_me;
  return query
  with mine as (
    select s.local_date, s.active_seconds, s.activity, s.activity_name
    from public.workout_sessions s join public.workout_scores ws on ws.session_id = s.id
    where s.user_id = uid and ws.status = 'accepted' and s.local_date between b.starts_on and b.ends_on
  ),
  weeks as (
    -- No season touches more than 14 weeks.
    select w.monday, (select count(*)::int from mine x where x.local_date between w.monday and w.monday + 6) as k
    from (select b.starts_on - extract(isodow from b.starts_on)::int + 1 + 7 * i as monday from generate_series(0, 13) i) w
    where w.monday <= least(b.ends_on, today)
  ),
  top as (
    select m.activity, mode() within group (order by m.activity_name) as nm, count(*) as k
    from mine m group by m.activity order by count(*) desc, m.activity limit 1
  )
  select pid, public.period_name(pid), public.recap_status(pid, today),
         coalesce((select sum(l.points) from public.points_ledger l where l.user_id = uid and l.season_id = pid), 0)::bigint,
         (select count(*)::int from mine), (select count(distinct m.local_date)::int from mine m),
         (select coalesce(sum(m.active_seconds), 0)::int / 60 from mine m),
         (select count(*)::int from weeks w where w.k > 0), (select coalesce(max(w.k), 0) from weeks w),
         (select t.activity from top t), (select t.nm from top t),
         c.city, c.rank, c.total_ranked, n.country, n.rank, n.total_ranked,
         coalesce((
           select array_agg(d.name || ' · ' || public.period_name(a.period_id)
                            || case when d.kind = 'monthly_award' and a.scope = 'country' then ' (national)' else '' end
                            order by a.earned_at, d.sort)
           from public.athlete_achievements a join public.achievement_definitions d on d.key = a.definition_key
           where a.user_id = uid and a.revoked_at is null and d.kind in ('monthly_award', 'championship')
             and (select x.starts_on from public.period_bounds(a.period_id) x) between b.starts_on and b.ends_on
         ), '{}'),
         coalesce((select array_agg(w.k order by w.monday) from weeks w), '{}');
end;
$$;

-- My squad's season (my current squad). Squad totals only: no member's own numbers.
-- Errors (P0001): no_squad, invalid_period.
create function public.squad_season_recap(period text default 'this_season')
returns table (period_id text, period_name text, status text, squad_id uuid, squad_name text, members int,
               points bigint, workouts int, active_members int, active_minutes int, city text, city_rank bigint,
               city_ranked int, country text, country_rank bigint, country_ranked int, titles text[],
               by_week int[])
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  uid uuid := public.require_user_uid();
  today date := public.local_today(uid);
  pid text := public.recap_season_id(period, today);
  sid uuid;
  b record;
  c record;
  n record;
begin
  select m.squad_id into sid from public.squad_members m where m.user_id = uid and m.left_at is null;
  if sid is null then
    raise exception 'no_squad' using errcode = 'P0001';
  end if;
  select * into b from public.period_bounds(pid);
  select * into c from public.leaderboard('squads', 'city', pid) l where l.is_me;
  select * into n from public.leaderboard('squads', 'country', pid) l where l.is_me;
  return query
  with done as (
    select s.user_id, s.active_seconds, s.local_date
    from public.workout_sessions s join public.workout_scores ws on ws.session_id = s.id
    where s.squad_id = sid and ws.status = 'accepted' and s.local_date between b.starts_on and b.ends_on
  ),
  weeks as (
    -- No season touches more than 14 weeks.
    select w.monday, (select count(*)::int from done x where x.local_date between w.monday and w.monday + 6) as k
    from (select b.starts_on - extract(isodow from b.starts_on)::int + 1 + 7 * i as monday from generate_series(0, 13) i) w
    where w.monday <= least(b.ends_on, today)
  )
  select pid, public.period_name(pid), public.recap_status(pid, today), sid, sq.name,
         (select count(*)::int from public.squad_members m where m.squad_id = sid and m.left_at is null),
         coalesce((select sum(l.points) from public.points_ledger l where l.squad_id = sid and l.season_id = pid), 0)::bigint,
         (select count(*)::int from done), (select count(distinct d.user_id)::int from done d),
         (select coalesce(sum(d.active_seconds), 0)::int / 60 from done d),
         c.city, c.rank, c.total_ranked, n.country, n.rank, n.total_ranked,
         coalesce((
           select array_agg(d.name || ' · ' || public.period_name(a.period_id)
                            || case when d.kind = 'monthly_award' and a.scope = 'country' then ' (national)' else '' end
                            order by a.earned_at, d.sort)
           from public.squad_achievements a join public.achievement_definitions d on d.key = a.definition_key
           where a.squad_id = sid and a.revoked_at is null and d.kind in ('monthly_award', 'championship')
             and (select x.starts_on from public.period_bounds(a.period_id) x) between b.starts_on and b.ends_on
         ), '{}'),
         coalesce((select array_agg(w.k order by w.monday) from weeks w), '{}')
  from public.squads sq where sq.id = sid;
end;
$$;

revoke all on function public.season_recap(text), public.squad_season_recap(text) from public, anon;
grant execute on function public.season_recap(text), public.squad_season_recap(text) to authenticated;
