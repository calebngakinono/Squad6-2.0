-- Season recaps (v2 workstream 9, 2026-12-19): the numbers behind a season, for me and for my squad, to look
-- back on and share. Read-only functions over existing data; no new table, nothing written. They return only
-- what boards and profiles already show others (points, workout counts and minutes, city/country rank,
-- titles): no times, places, routes, heart rate, body or food data. Ranks come from leaderboard() itself, so
-- a recap always agrees with the boards (frozen for a closed season).

-- 'this_season', 'last_season' or a season id. Errors (P0001): invalid_period.
create function public.recap_season_id(period text, today date)
returns text
language plpgsql
stable
set search_path = ''
as $$
begin
  case coalesce(period, 'this_season')
    when 'this_season' then return public.season_id_of(today);
    when 'last_season' then return public.season_id_of(public.season_start_of(today) - 1);
    else
      if period !~ '^[0-9]{4}-(winter|spring|summer|fall)$' then
        raise exception 'invalid_period' using errcode = 'P0001';
      end if;
      return period;
  end case;
end;
$$;

-- Running (the season isn't over), provisional (over, not yet closed) or final.
create function public.recap_status(pid text, today date)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select case when today <= b.ends_on then 'running'
              when exists (select 1 from public.competition_periods p where p.id = pid and p.finalized_at is not null) then 'final'
              else 'provisional' end
  from public.period_bounds(pid) b;
$$;

-- My season. Ranks are null without a city or without points.
create function public.season_recap(period text default 'this_season')
returns table (period_id text, period_name text, status text, points bigint, workouts int, active_days int,
               active_minutes int, weeks_active int, best_week int, top_activity text, top_activity_name text,
               city text, city_rank bigint, city_ranked int, country text, country_rank bigint, country_ranked int,
               titles text[])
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
  weeks as (select date_trunc('week', m.local_date) as wk, count(*)::int as k from mine m group by 1),
  top as (
    select m.activity, mode() within group (order by m.activity_name) as nm, count(*) as k
    from mine m group by m.activity order by count(*) desc, m.activity limit 1
  )
  select pid, public.period_name(pid), public.recap_status(pid, today),
         coalesce((select sum(l.points) from public.points_ledger l where l.user_id = uid and l.season_id = pid), 0)::bigint,
         (select count(*)::int from mine), (select count(distinct m.local_date)::int from mine m),
         (select coalesce(sum(m.active_seconds), 0)::int / 60 from mine m),
         (select count(*)::int from weeks), (select coalesce(max(w.k), 0) from weeks w),
         (select t.activity from top t), (select t.nm from top t),
         c.city, c.rank, c.total_ranked, n.country, n.rank, n.total_ranked,
         coalesce((
           select array_agg(d.name || ' · ' || public.period_name(a.period_id) order by a.earned_at, d.sort)
           from public.athlete_achievements a join public.achievement_definitions d on d.key = a.definition_key
           where a.user_id = uid and a.revoked_at is null and d.kind in ('monthly_award', 'championship')
             and (select x.starts_on from public.period_bounds(a.period_id) x) between b.starts_on and b.ends_on
         ), '{}');
end;
$$;

-- My squad's season (my current squad). Squad totals only: no member's own numbers.
-- Errors (P0001): no_squad, invalid_period.
create function public.squad_season_recap(period text default 'this_season')
returns table (period_id text, period_name text, status text, squad_id uuid, squad_name text, members int,
               points bigint, workouts int, active_members int, active_minutes int, city text, city_rank bigint,
               city_ranked int, country text, country_rank bigint, country_ranked int, titles text[])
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
    select s.user_id, s.active_seconds
    from public.workout_sessions s join public.workout_scores ws on ws.session_id = s.id
    where s.squad_id = sid and ws.status = 'accepted' and s.local_date between b.starts_on and b.ends_on
  )
  select pid, public.period_name(pid), public.recap_status(pid, today), sid, sq.name,
         (select count(*)::int from public.squad_members m where m.squad_id = sid and m.left_at is null),
         coalesce((select sum(l.points) from public.points_ledger l where l.squad_id = sid and l.season_id = pid), 0)::bigint,
         (select count(*)::int from done), (select count(distinct d.user_id)::int from done d),
         (select coalesce(sum(d.active_seconds), 0)::int / 60 from done d),
         c.city, c.rank, c.total_ranked, n.country, n.rank, n.total_ranked,
         coalesce((
           select array_agg(d.name || ' · ' || public.period_name(a.period_id) order by a.earned_at, d.sort)
           from public.squad_achievements a join public.achievement_definitions d on d.key = a.definition_key
           where a.squad_id = sid and a.revoked_at is null and d.kind in ('monthly_award', 'championship')
             and (select x.starts_on from public.period_bounds(a.period_id) x) between b.starts_on and b.ends_on
         ), '{}')
  from public.squads sq where sq.id = sid;
end;
$$;

revoke all on function public.recap_season_id(text, date), public.recap_status(text, date) from public, anon, authenticated;
revoke all on function public.season_recap(text), public.squad_season_recap(text) from public, anon;
grant execute on function public.season_recap(text), public.squad_season_recap(text) to authenticated;
