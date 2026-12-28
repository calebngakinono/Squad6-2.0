begin;
select plan(29);

-- Achievements and the trophy cabinet (supabase/migrations/*_achievements.sql).
insert into auth.users (id, email)
select ('00000000-0000-0000-0000-0000000000' || lpad(n::text, 2, '0'))::uuid, 'a' || n || '@example.com' from generate_series(1, 5) n;
create function pg_temp.uid(n int) returns uuid language sql immutable as $$
  select ('00000000-0000-0000-0000-0000000000' || lpad(n::text, 2, '0'))::uuid
$$;
create function pg_temp.act_as(n int) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', pg_temp.uid(n))::text, true);
$$;
grant execute on function pg_temp.uid(int), pg_temp.act_as(int) to authenticated;
update public.profile_private set home_timezone = 'UTC';
insert into public.squads (id, name, city, city_id) values ('eeeeeeee-0000-0000-0000-000000000001', 'Trophy Squad', 'x', 5419384);

-- A workout scored with a status, as the scoring engine would write it (the trigger does the rest).
create function pg_temp.workout(n int, at timestamptz, status text default 'accepted', squad uuid default null) returns uuid
language plpgsql as $$
declare id uuid := gen_random_uuid();
begin
  insert into public.workout_sessions (id, user_id, client_session_id, activity, state, started_at, ended_at, active_seconds, home_timezone, local_date, squad_id)
  values (id, pg_temp.uid(n), gen_random_uuid(), 'run', 'submitted', at, at + interval '40 minutes', 2400, 'UTC', (at at time zone 'UTC')::date, squad);
  insert into public.workout_scores (session_id, rule_version, status, categories, base, total)
  values (id, 'v1', status, '{location}', case when status = 'accepted' then 170 else 0 end, case when status = 'accepted' then 170 else 0 end);
  return id;
end;
$$;
create function pg_temp.has(n int, key text) returns boolean language sql as $$
  select exists (select 1 from public.athlete_achievements where user_id = pg_temp.uid(n) and definition_key = key)
$$;

-- 1. Milestones ---------------------------------------------------------------------------------------
select pg_temp.workout(1, '2026-11-02 07:00+00', 'recorded');
select ok(not pg_temp.has(1, 'workouts_1'), 'a recorded workout (no points) earns nothing');
select pg_temp.workout(1, '2026-11-03 07:00+00');
select ok(pg_temp.has(1, 'workouts_1'), 'the first accepted workout earns First workout, straight away');
select is((select earned_at from public.athlete_achievements where user_id = pg_temp.uid(1) and definition_key = 'workouts_1'),
  '2026-11-03 07:40+00'::timestamptz, 'dated when that workout finished');
select pg_temp.workout(1, ('2026-11-0' || d || ' 18:00+00')::timestamptz) from generate_series(4, 7) d;
select is((select stats from public.athlete_achievements where user_id = pg_temp.uid(1) and definition_key = 'workouts_5'),
  '{"accepted_workouts": 5}'::jsonb, '5 workouts, with the count behind it');
select public.award_athlete_achievements(pg_temp.uid(1));
select public.award_athlete_achievements(pg_temp.uid(1));
select is((select count(*)::int from public.athlete_achievements where user_id = pg_temp.uid(1) and definition_key = 'workouts_5'), 1,
  'awarding again never gives it twice');
select is((select criteria_version from public.athlete_achievements where user_id = pg_temp.uid(1) and definition_key = 'workouts_5'), 1,
  'the criteria version is kept with the award');

-- 2. Consistency: two accepted workouts a week -------------------------------------------------------------
-- u2: weeks of 2, 9, 16 Nov with two each, then a gap (23 Nov: one), then 30 Nov to 21 Dec with two each.
select pg_temp.workout(2, w + interval '1 day 7 hours') , pg_temp.workout(2, w + interval '3 days 7 hours')
from unnest(array['2026-11-02', '2026-11-09', '2026-11-16', '2026-11-30', '2026-12-07', '2026-12-14']::timestamptz[]) w;
select pg_temp.workout(2, '2026-11-24 07:00+00');
select ok(not pg_temp.has(2, 'streak_4'), 'three good weeks, then a week with one workout: no 4-week streak yet');
select pg_temp.workout(2, '2026-12-22 07:00+00');
select ok(not pg_temp.has(2, 'streak_4'), 'one workout in the fourth week is not enough');
select pg_temp.workout(2, '2026-12-23 07:00+00');
select ok(pg_temp.has(2, 'streak_4'), 'the second workout of the fourth week in a row earns it');
select is((select earned_at from public.athlete_achievements where user_id = pg_temp.uid(2) and definition_key = 'streak_4'),
  '2026-12-23 07:40+00'::timestamptz, 'dated at the workout that completed the fourth week');
select set_config('request.jwt.claims', json_build_object('sub', pg_temp.uid(2))::text, true);
select is((select weeks_in_a_row from public.achievement_progress()), 4, 'my progress: four weeks in a row');

-- 3. Founding Athlete, limited (here to 2 to test the limit) ------------------------------------------------
select is((select stats ->> 'number' from public.athlete_achievements where user_id = pg_temp.uid(1) and definition_key = 'founding_athlete'), '1',
  'the first athlete to get a workout accepted is Founding Athlete number 1');
update public.achievement_definitions set criteria = '{"limit": 2}' where key = 'founding_athlete';
select pg_temp.workout(3, '2026-12-01 07:00+00');
select ok(not pg_temp.has(3, 'founding_athlete'), 'once the limit is reached nobody else gets it');
select is((select count(*)::int from public.athlete_achievements where definition_key = 'founding_athlete'), 2, 'exactly the limit');

-- 4. Squad milestones ------------------------------------------------------------------------------------
select pg_temp.workout(4, '2026-10-01 06:00+00'::timestamptz + make_interval(hours => k * 5), 'accepted', 'eeeeeeee-0000-0000-0000-000000000001')
from generate_series(1, 50) k;
select ok(exists (select 1 from public.squad_achievements where squad_id = 'eeeeeeee-0000-0000-0000-000000000001' and definition_key = 'squad_workouts_50'),
  'a squad earns 50 squad workouts from workouts done as that squad');

-- 5. What the app may do and see --------------------------------------------------------------------------
set local role authenticated;
select pg_temp.act_as(1);
select throws_ok($$insert into public.athlete_achievements (user_id, definition_key, criteria_version, award_key, earned_at)
  values (pg_temp.uid(1), 'workouts_1000', 1, 'fake', now())$$, '42501', null, 'athletes can never write their own achievements');
select throws_ok($$update public.profiles set featured_achievement_id = null where id = pg_temp.uid(1)$$, '42501', null,
  'the featured badge is set through its function only');
select lives_ok($$select public.set_featured_achievement((select id from public.athlete_achievements where user_id = pg_temp.uid(1) and definition_key = 'workouts_5'))$$,
  'I can feature one of mine');
select throws_ok($$select public.set_featured_achievement(gen_random_uuid())$$,
  'P0001', 'achievement_not_found', 'an id that isn''t mine is refused');

select pg_temp.act_as(2);
select throws_ok(format($$select public.set_featured_achievement(%L)$$,
  (select id from public.athlete_achievements where user_id = pg_temp.uid(1) and definition_key = 'workouts_1')), 'P0001', 'achievement_not_found',
  'nobody can feature someone else''s achievement');
select is((select count(*)::int from public.athlete_achievements where user_id = pg_temp.uid(1)), 3, 'others see my achievements');
select is((select name from public.featured_badges(array[pg_temp.uid(1)])), '5 workouts', 'and my featured badge');
select is((select period_id from public.featured_badges(array[pg_temp.uid(1)])), null, 'a milestone belongs to no season');

select pg_temp.act_as(1);
update public.profile_private set hide_achievements = true where user_id = pg_temp.uid(1);
select is((select count(*)::int from public.athlete_achievements where user_id = pg_temp.uid(1)), 3, 'hidden, I still see mine');
select pg_temp.act_as(2);
select is((select count(*)::int from public.athlete_achievements where user_id = pg_temp.uid(1)), 0, 'hidden: others see none');
select is((select count(*)::int from public.featured_badges(array[pg_temp.uid(1)])), 0, 'and no featured badge');

reset role;
update public.profile_private set hide_achievements = false where user_id = pg_temp.uid(1);
update public.athlete_achievements set revoked_at = now(), revoked_reason = 'test' where user_id = pg_temp.uid(1) and definition_key = 'workouts_5';
set local role authenticated;
select pg_temp.act_as(2);
select is((select count(*)::int from public.featured_badges(array[pg_temp.uid(1)])), 0, 'a revoked award is never shown as a badge');

-- A title next to a name says which season it was won in, because its picture is drawn in that season.
reset role;
insert into public.athlete_achievements (user_id, definition_key, criteria_version, award_key, earned_at, period_id, scope, city_id, country_code)
values (pg_temp.uid(1), 'city_champion', 1, 'test:city_champion', '2026-12-15 00:00+00', '2026-fall', 'city', 5419384, 'US');
update public.profiles set featured_achievement_id = (select id from public.athlete_achievements where award_key = 'test:city_champion') where id = pg_temp.uid(1);
set local role authenticated;
select pg_temp.act_as(2);
select is((select definition_key || ' ' || period_id from public.featured_badges(array[pg_temp.uid(1)])), 'city_champion 2026-fall', 'a title comes with its season');
select pg_temp.act_as(5);
select ok((select count(*) from public.achievement_definitions where active and key in ('workouts_1', 'founding_athlete', 'squad_workouts_50')) = 3, 'every signed-in athlete can read what can be earned');

select * from finish();
rollback;
