-- Monthly awards (v2 workstream 7, 2026-12-19). Eight awards given once a month is final, written into the
-- achievement tables from workstream 5 (kind 'monthly_award'). Adds no table: eight definitions, a notification
-- kind and preference, and the job that closes a month. No existing data changes.
--
-- How it works:
-- - A month is final 8 days after its last day (period_final_at: late imports and reviews are settled). An
--   hourly job (finalize_due_months) closes every month that is due, oldest first, one transaction each:
--   awards are written, then competition_periods.finalized_at is set. A closed month is never closed again,
--   and award_key is unique, so nothing can be given twice even if the job runs twice at once.
-- - Exclusive awards are won per city and per country (the athlete's or squad's competition city on the
--   month's last day). A place needs a minimum number of ranked competitors (docs/scoring-integrity.md), so a
--   one-person city has no "Athlete of the Month".
-- - Ties (v2-roadmap decision 4): the award's measure, then points, then the earlier date on which the final
--   total was reached; still equal = co-winners, both get it. Never by name or id.
-- - Only points and accepted workouts count (the same data as the boards); people who hide from rankings
--   neither win nor count as competitors in exclusive awards. Thresholds are fixed, never a person's own
--   weekly goal. Qualification lives in each definition's criteria (criteria_version), so it can be changed by
--   a later migration without touching awards already given.
-- - Never touches points.

-- 1. The eight awards ------------------------------------------------------------------------------------
-- A "week of the month" is a Monday-to-Sunday week that ends in the month (4 or 5 a month), so the job never
-- waits on the next month's data.
insert into public.achievement_definitions (key, kind, subject, exclusive, name, description, criteria, artwork, sort) values
  ('athlete_of_the_month', 'monthly_award', 'athlete', true, 'Athlete of the Month',
   'The most points in their city or their country in a month.',
   '{"measure": "points", "scopes": ["city", "country"], "min_competitors": {"city": 5, "country": 10}}',
   'award:athlete-of-the-month', 301),
  ('most_consistent', 'monthly_award', 'athlete', true, 'Most Consistent',
   'The most days with a workout that counted in a month (at least 12), in their city or their country.',
   '{"measure": "active_days", "min_active_days": 12, "scopes": ["city", "country"], "min_competitors": {"city": 5, "country": 10}}',
   'award:most-consistent', 302),
  ('most_improved', 'monthly_award', 'athlete', true, 'Most Improved',
   'The biggest rise in points over the month before (which needed at least 200), in their city or their country.',
   '{"measure": "improvement", "min_previous_points": 200, "scopes": ["city", "country"], "min_competitors": {"city": 5, "country": 10}}',
   'award:most-improved', 303),
  ('rookie_of_the_month', 'monthly_award', 'athlete', true, 'Rookie of the Month',
   'The most points among athletes whose first workout that counted was that month, in their city or their country.',
   '{"measure": "rookie_points", "scopes": ["city", "country"], "min_competitors": {"city": 5, "country": 10}}',
   'award:rookie-of-the-month', 304),
  ('perfect_month', 'monthly_award', 'athlete', false, 'Perfect Month',
   'At least 3 workouts that counted in every week (Monday to Sunday) ending in the month.',
   '{"workouts_per_week": 3}',
   'award:perfect-month', 305),
  ('squad_of_the_month', 'monthly_award', 'squad', true, 'Squad of the Month',
   'The most squad points in its city or its country in a month (squads of 4 or more).',
   '{"measure": "points", "min_members": 4, "scopes": ["city", "country"], "min_competitors": {"city": 3, "country": 5}}',
   'award:squad-of-the-month', 301),
  ('most_improved_squad', 'monthly_award', 'squad', true, 'Most Improved Squad',
   'The biggest rise in squad points over the month before (which needed at least 800), in its city or its country.',
   '{"measure": "improvement", "min_previous_points": 800, "min_members": 4, "scopes": ["city", "country"], "min_competitors": {"city": 3, "country": 5}}',
   'award:most-improved-squad', 302),
  ('unbroken_squad', 'monthly_award', 'squad', false, 'Unbroken Squad',
   'Every member (4 or more) did at least 2 workouts that counted in every week (Monday to Sunday) ending in the month.',
   '{"workouts_per_week": 2, "min_members": 4}',
   'award:unbroken-squad', 303);

-- 2. Notifications: one more kind, "awards" (monthly awards now, championships later) -----------------------
alter table public.notification_preferences add column awards boolean not null default true;
alter table public.notification_outbox drop constraint notification_outbox_kind_check;
alter table public.notification_outbox add constraint notification_outbox_kind_check
  check (kind in ('scoring', 'goal_progress', 'squad_activity', 'squad_messages', 'challenges', 'reminders',
                  'direct_messages', 'moderation', 'commitments', 'awards'));

-- 3. Closing a month -------------------------------------------------------------------------------------
-- Mondays of the weeks that end in the month.
create function public.month_weeks(starts_on date, ends_on date)
returns setof date
language sql
immutable
set search_path = ''
as $$
  select w::date from generate_series(date_trunc('week', starts_on::timestamp), ends_on::timestamp, interval '7 days') w
  where w::date + 6 between starts_on and ends_on;
$$;

-- Gives the month's awards and marks it final. Returns how many awards were given (0 when already final).
-- announce: notify the winners (the job doesn't for months that closed long ago). Errors (P0001):
-- invalid_period, period_not_over.
create function public.finalize_month(target text, announce boolean default true)
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  per public.competition_periods;
  prev text;
  final_at timestamptz;
  given int := 0;
  n int;
  note record;
begin
  perform public.ensure_competition_periods();
  select * into per from public.competition_periods p where p.id = target and p.kind = 'month' for update;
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
  prev := public.month_id_of(per.starts_on - 1);

  -- Exclusive athlete awards, per city and per country.
  insert into public.athlete_achievements (user_id, definition_key, criteria_version, award_key, earned_at, period_id,
                                           scope, city_id, country_code, stats, source)
  with pts as (
    select l.user_id, sum(l.points)::bigint as points, max(l.local_date) as last_day
    from public.points_ledger l where l.user_id is not null and l.month_id = per.id group by l.user_id
  ),
  athletes as (
    select p.user_id, p.points, p.last_day,
           coalesce((select sum(l.points) from public.points_ledger l where l.user_id = p.user_id and l.month_id = prev), 0)::bigint as prev_points,
           (select count(distinct s.local_date) from public.workout_sessions s join public.workout_scores ws on ws.session_id = s.id
             where s.user_id = p.user_id and ws.status = 'accepted' and s.local_date between per.starts_on and per.ends_on)::int as active_days,
           (select min(s.local_date) from public.workout_sessions s join public.workout_scores ws on ws.session_id = s.id
             where s.user_id = p.user_id and ws.status = 'accepted') between per.starts_on and per.ends_on as rookie,
           c.id as city_id, c.name as city_name, c.country_code, c.country as country_name
    from pts p
    join public.profiles pr on pr.id = p.user_id
    left join public.profile_private x on x.user_id = p.user_id
    left join public.cities c on c.id = public.athlete_city_on(p.user_id, per.ends_on)
    where p.points > 0 and not coalesce(x.hide_from_rankings, false)
  ),
  placed as (
    select a.*, sc.scope,
           case sc.scope when 'city' then a.city_id::text else a.country_code end as place,
           case sc.scope when 'city' then a.city_name else a.country_name end as place_name
    from athletes a cross join (values ('city'), ('country')) sc(scope)
  ),
  fields as (
    select pl.*, count(*) over (partition by pl.scope, pl.place)::int as competitors from placed pl where pl.place is not null
  ),
  measured as (
    select d.key, d.criteria_version, d.criteria, f.*,
           case d.criteria ->> 'measure' when 'active_days' then f.active_days::bigint
                                         when 'improvement' then f.points - f.prev_points
                                         else f.points end as score
    from public.achievement_definitions d
    join fields f on d.criteria -> 'scopes' ? f.scope
    where d.active and d.kind = 'monthly_award' and d.subject = 'athlete' and d.exclusive
      and f.competitors >= coalesce((d.criteria -> 'min_competitors' ->> f.scope)::int, 1)
      and case d.criteria ->> 'measure'
            when 'points' then true
            when 'active_days' then f.active_days >= coalesce((d.criteria ->> 'min_active_days')::int, 1)
            when 'improvement' then f.prev_points >= coalesce((d.criteria ->> 'min_previous_points')::int, 1) and f.points > f.prev_points
            when 'rookie_points' then f.rookie
            else false end
  ),
  ranked as (
    select m.*, rank() over (partition by m.key, m.scope, m.place order by m.score desc, m.points desc, m.last_day) as r
    from measured m
  ),
  winners as (
    select r.*, count(*) over (partition by r.key, r.scope, r.place)::int as sharing from ranked r where r.r = 1
  )
  select w.user_id, w.key, w.criteria_version, w.key || ':' || per.id || ':' || w.scope || ':' || w.place || ':' || w.user_id,
         final_at, per.id, w.scope, w.city_id, w.country_code,
         jsonb_strip_nulls(jsonb_build_object(
           'place', w.place_name, 'points', w.points,
           'active_days', case when w.criteria ->> 'measure' = 'active_days' then w.active_days end,
           'previous_points', case when w.criteria ->> 'measure' = 'improvement' then w.prev_points end,
           'improvement', case when w.criteria ->> 'measure' = 'improvement' then w.score end,
           'competitors', w.competitors, 'co_winners', nullif(w.sharing, 1))),
         jsonb_build_object('finalized', per.id)
  from winners w
  on conflict (award_key) do nothing;
  get diagnostics n = row_count;
  given := given + n;

  -- Perfect Month: everyone who did it.
  insert into public.athlete_achievements (user_id, definition_key, criteria_version, award_key, earned_at, period_id, stats, source)
  select q.user_id, d.key, d.criteria_version, d.key || ':' || per.id || ':' || q.user_id, final_at, per.id,
         jsonb_build_object('weeks', q.weeks, 'workouts_per_week', (d.criteria ->> 'workouts_per_week')::int, 'workouts', q.workouts),
         jsonb_build_object('finalized', per.id)
  from public.achievement_definitions d
  cross join lateral (
    select k.user_id, count(*)::int as weeks, sum(k.n)::int as workouts
    from (
      select s.user_id, wk.monday, count(*)::int as n
      from public.month_weeks(per.starts_on, per.ends_on) wk(monday)
      join public.workout_sessions s on s.local_date between wk.monday and wk.monday + 6
      join public.workout_scores ws on ws.session_id = s.id and ws.status = 'accepted'
      group by s.user_id, wk.monday
      having count(*) >= (d.criteria ->> 'workouts_per_week')::int
    ) k
    group by k.user_id
    having count(*) = (select count(*) from public.month_weeks(per.starts_on, per.ends_on))
  ) q
  where d.key = 'perfect_month' and d.active
  on conflict (award_key) do nothing;
  get diagnostics n = row_count;
  given := given + n;

  -- Exclusive squad awards, per city and per country. Members are counted on the month's last day, like the
  -- boards; a squad closed before then doesn't compete.
  insert into public.squad_achievements (squad_id, definition_key, criteria_version, award_key, earned_at, period_id,
                                         scope, city_id, country_code, stats, source)
  with pts as (
    select l.squad_id, sum(l.points)::bigint as points, max(l.local_date) as last_day
    from public.points_ledger l where l.squad_id is not null and l.month_id = per.id group by l.squad_id
  ),
  squads_in as (
    select p.squad_id, p.points, p.last_day,
           coalesce((select sum(l.points) from public.points_ledger l where l.squad_id = p.squad_id and l.month_id = prev), 0)::bigint as prev_points,
           (select count(*) from public.squad_members m where m.squad_id = p.squad_id and m.joined_at::date <= per.ends_on
              and (m.left_at is null or m.left_at::date > per.ends_on))::int as members,
           c.id as city_id, c.name as city_name, c.country_code, c.country as country_name
    from pts p
    join public.squads s on s.id = p.squad_id
    left join public.cities c on c.id = public.squad_city_on(p.squad_id, per.ends_on)
    where p.points > 0 and (s.archived_at is null or s.archived_at::date > per.ends_on)
  ),
  placed as (
    select a.*, sc.scope,
           case sc.scope when 'city' then a.city_id::text else a.country_code end as place,
           case sc.scope when 'city' then a.city_name else a.country_name end as place_name
    from squads_in a cross join (values ('city'), ('country')) sc(scope)
    where a.members >= 4
  ),
  fields as (
    select pl.*, count(*) over (partition by pl.scope, pl.place)::int as competitors from placed pl where pl.place is not null
  ),
  measured as (
    select d.key, d.criteria_version, d.criteria, f.*,
           case d.criteria ->> 'measure' when 'improvement' then f.points - f.prev_points else f.points end as score
    from public.achievement_definitions d
    join fields f on d.criteria -> 'scopes' ? f.scope
    where d.active and d.kind = 'monthly_award' and d.subject = 'squad' and d.exclusive
      and f.members >= coalesce((d.criteria ->> 'min_members')::int, 4)
      and f.competitors >= coalesce((d.criteria -> 'min_competitors' ->> f.scope)::int, 1)
      and case d.criteria ->> 'measure'
            when 'points' then true
            when 'improvement' then f.prev_points >= coalesce((d.criteria ->> 'min_previous_points')::int, 1) and f.points > f.prev_points
            else false end
  ),
  ranked as (
    select m.*, rank() over (partition by m.key, m.scope, m.place order by m.score desc, m.points desc, m.last_day) as r
    from measured m
  ),
  winners as (
    select r.*, count(*) over (partition by r.key, r.scope, r.place)::int as sharing from ranked r where r.r = 1
  )
  select w.squad_id, w.key, w.criteria_version, w.key || ':' || per.id || ':' || w.scope || ':' || w.place || ':' || w.squad_id,
         final_at, per.id, w.scope, w.city_id, w.country_code,
         jsonb_strip_nulls(jsonb_build_object(
           'place', w.place_name, 'points', w.points, 'members', w.members,
           'previous_points', case when w.criteria ->> 'measure' = 'improvement' then w.prev_points end,
           'improvement', case when w.criteria ->> 'measure' = 'improvement' then w.score end,
           'competitors', w.competitors, 'co_winners', nullif(w.sharing, 1))),
         jsonb_build_object('finalized', per.id)
  from winners w
  on conflict (award_key) do nothing;
  get diagnostics n = row_count;
  given := given + n;

  -- Unbroken Squad: every member on the month's last day hit the weekly bar every week.
  insert into public.squad_achievements (squad_id, definition_key, criteria_version, award_key, earned_at, period_id, stats, source)
  select q.squad_id, d.key, d.criteria_version, d.key || ':' || per.id || ':' || q.squad_id, final_at, per.id,
         jsonb_build_object('members', q.members, 'weeks', (select count(*) from public.month_weeks(per.starts_on, per.ends_on))::int,
                            'workouts_per_week', (d.criteria ->> 'workouts_per_week')::int),
         jsonb_build_object('finalized', per.id)
  from public.achievement_definitions d
  cross join lateral (
    select m.squad_id, count(*)::int as members
    from public.squad_members m
    join public.squads s on s.id = m.squad_id and (s.archived_at is null or s.archived_at::date > per.ends_on)
    where m.joined_at::date <= per.ends_on and (m.left_at is null or m.left_at::date > per.ends_on)
    group by m.squad_id
    having count(*) >= coalesce((d.criteria ->> 'min_members')::int, 4)
       -- nobody in the squad missed the bar in any week
       and bool_and((
         select count(*) from public.month_weeks(per.starts_on, per.ends_on) wk(monday)
         where (select count(*) from public.workout_sessions x join public.workout_scores ws on ws.session_id = x.id
                where x.user_id = m.user_id and ws.status = 'accepted' and x.local_date between wk.monday and wk.monday + 6)
               >= (d.criteria ->> 'workouts_per_week')::int
       ) = (select count(*) from public.month_weeks(per.starts_on, per.ends_on)))
  ) q
  where d.key = 'unbroken_squad' and d.active
  on conflict (award_key) do nothing;
  get diagnostics n = row_count;
  given := given + n;

  update public.competition_periods set finalized_at = now() where id = per.id;

  if announce then
    for note in
      select aa.user_id as who, aa.id, d.name, aa.stats ->> 'place' as place, '' as link
      from public.athlete_achievements aa join public.achievement_definitions d on d.key = aa.definition_key
      where aa.period_id = per.id and d.kind = 'monthly_award' and aa.revoked_at is null and aa.created_at = now()
      union all
      select m.user_id, sa.id, d.name || ' · ' || s.name, sa.stats ->> 'place', '?kind=squad'
      from public.squad_achievements sa join public.achievement_definitions d on d.key = sa.definition_key
      join public.squads s on s.id = sa.squad_id
      join public.squad_members m on m.squad_id = sa.squad_id and m.left_at is null
      where sa.period_id = per.id and d.kind = 'monthly_award' and sa.revoked_at is null and sa.created_at = now()
    loop
      perform public.enqueue_notification(note.who, 'awards', note.name,
        public.period_name(per.id) || coalesce(' · ' || note.place, '') || '. It''s in your trophy cabinet.',
        '/achievement/' || note.id || note.link,
        'award:' || note.id || ':' || note.who);
    end loop;
  end if;
  return given;
end;
$$;

-- Closes every month that is due, oldest first. Safe to run any number of times. Returns months closed.
create function public.finalize_due_months()
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  m text;
  closed int := 0;
begin
  perform public.ensure_competition_periods();
  for m in
    select p.id from public.competition_periods p
    where p.kind = 'month' and p.finalized_at is null and public.period_final_at(p.id) <= now()
    order by p.starts_on
  loop
    -- Winners of a month that closed long ago (the first run on a database with old data) aren't notified.
    perform public.finalize_month(m, now() < public.period_final_at(m) + interval '7 days');
    closed := closed + 1;
  end loop;
  return closed;
end;
$$;

revoke all on function public.month_weeks(date, date), public.finalize_month(text, boolean), public.finalize_due_months()
  from public, anon, authenticated;

select cron.schedule('squadsix-finalize-months', '17 * * * *', $$select public.finalize_due_months();$$);
