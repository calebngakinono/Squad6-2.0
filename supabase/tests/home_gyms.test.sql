begin;
select plan(17);

-- Home gyms and training places (supabase/migrations/*_home_gyms.sql).
insert into auth.users (id, email)
select ('00000000-0000-0000-0000-0000000000' || lpad(n::text, 2, '0'))::uuid, 'g' || n || '@example.com' from generate_series(1, 2) n;
create function pg_temp.uid(n int) returns uuid language sql immutable as $$
  select ('00000000-0000-0000-0000-0000000000' || lpad(n::text, 2, '0'))::uuid
$$;
create function pg_temp.act_as(n int) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', pg_temp.uid(n))::text, true);
$$;
grant execute on function pg_temp.uid(int), pg_temp.act_as(int) to authenticated;
update public.profile_private set home_timezone = 'UTC';
-- A workout started now and one from yesterday, both mine (user 1), with a score.
insert into public.workout_sessions (id, user_id, client_session_id, activity, state, started_at, ended_at, active_seconds, home_timezone, local_date)
values ('dddddddd-0000-0000-0000-000000000001', pg_temp.uid(1), gen_random_uuid(), 'strength', 'active', now() - interval '10 minutes', null, 0, 'UTC', current_date),
       ('dddddddd-0000-0000-0000-000000000002', pg_temp.uid(1), gen_random_uuid(), 'strength', 'submitted', now() - interval '1 day', now() - interval '23 hours', 2700, 'UTC', current_date - 1);
insert into public.workout_scores (session_id, rule_version, status, categories, base, total)
values ('dddddddd-0000-0000-0000-000000000002', 'v1', 'accepted', '{live_set_log}', 170, 170);
create temp table before as select status, categories, total from public.workout_scores;
grant select on before to authenticated;

set local role authenticated;
select pg_temp.act_as(1);
-- 1. Environment and places -------------------------------------------------------------------------------
select lives_ok($$update public.profile_private set training_environment = 'home' where user_id = pg_temp.uid(1)$$, 'I set where I train');
select throws_ok($$update public.profile_private set training_environment = 'moon' where user_id = pg_temp.uid(1)$$, '23514', null, 'only known environments');
select lives_ok($$insert into public.training_places (name, kind, location_check) values ('  Garage gym  ', 'home', true)$$, 'I save a place');
select is((select name from public.training_places), 'Garage gym', 'its name is trimmed');
insert into public.training_places (name, kind) select 'Place ' || k, 'gym' from generate_series(1, 4) k;
select throws_ok($$insert into public.training_places (name, kind) values ('Sixth', 'gym')$$, 'P0001', 'too_many_places', 'at most five places');
select throws_ok($$insert into public.training_places (name, kind, user_id) values ('Theirs', 'gym', pg_temp.uid(2))$$, '42501', null,
  'I can''t save a place for someone else');

-- 2. Tagging workouts ---------------------------------------------------------------------------------------
select lives_ok($$select public.set_workout_place('dddddddd-0000-0000-0000-000000000001', (select id from public.training_places where name = 'Garage gym'), true)$$,
  'my workout starting now, checked at my place');
select is((select (place_name, location_checked) from public.workout_places where session_id = 'dddddddd-0000-0000-0000-000000000001'),
  ('Garage gym'::text, true), 'stored with the place''s name and the check');
select public.set_workout_place('dddddddd-0000-0000-0000-000000000002', (select id from public.training_places where name = 'Garage gym'), true);
select is((select location_checked from public.workout_places where session_id = 'dddddddd-0000-0000-0000-000000000002'), false,
  'a check can''t be claimed for yesterday''s workout; the place is kept, unchecked');
select public.set_workout_place('dddddddd-0000-0000-0000-000000000001', (select id from public.training_places where name = 'Place 1'), true);
select is((select location_checked from public.workout_places where session_id = 'dddddddd-0000-0000-0000-000000000001'), false,
  'nor for a place without the location check turned on');
select ok((select (status, categories, total) from public.workout_scores) = (select (status, categories, total) from before),
  'a place never changes a workout''s score or verification');
delete from public.training_places where name = 'Place 1';
select is((select place_name from public.workout_places where session_id = 'dddddddd-0000-0000-0000-000000000001'), 'Place 1',
  'removing a place keeps the name on past workouts');
select public.set_workout_place('dddddddd-0000-0000-0000-000000000001', null);
select is((select count(*)::int from public.workout_places where session_id = 'dddddddd-0000-0000-0000-000000000001'), 0, 'and I can clear it');

-- 3. Nobody else ------------------------------------------------------------------------------------------
select pg_temp.act_as(2);
select is((select count(*)::int from public.training_places), 0, 'nobody else sees my places');
select is((select count(*)::int from public.workout_places), 0, 'or where my workouts were');
select throws_ok($$select public.set_workout_place('dddddddd-0000-0000-0000-000000000002', null)$$, 'P0001', 'workout_not_found',
  'or changes it');
select throws_ok($$insert into public.workout_places (session_id, user_id, place_name, place_kind) values ('dddddddd-0000-0000-0000-000000000002', pg_temp.uid(2), 'x', 'gym')$$,
  '42501', null, 'the app never writes workout places directly');

select * from finish();
rollback;
