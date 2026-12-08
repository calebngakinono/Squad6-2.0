begin;
select plan(22);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000007a1', 'ia@example.com'),
  ('00000000-0000-0000-0000-0000000007b1', 'ib@example.com');
update public.profile_private set home_timezone = 'UTC'
  where user_id in ('00000000-0000-0000-0000-0000000007a1', '00000000-0000-0000-0000-0000000007b1');
select public.set_scoring_active('v1', '2026-01-01');
-- Scoring runs at commit (deferred triggers); a test never commits, so fire them as each statement ends.
set constraints all immediate;

create temp table ids (k text primary key, id uuid);
grant all on ids to authenticated;
create function pg_temp.id(key text) returns uuid language sql as $$ select id from ids where k = key $$;
create function pg_temp.as_user(c text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-0000000007' || c || '1', 'role', 'authenticated')::text, true);
$$;
-- An Apple Health record: `ago` minutes ago, lasting `mins`, from Ladder; heart rate when hr is true.
create function pg_temp.rec(rid text, ago int, mins int, hr boolean default true, entered boolean default false, bundle text default 'com.ladder.app')
returns jsonb language sql as $$
  select jsonb_strip_nulls(jsonb_build_object(
    'provider', 'healthkit', 'id', rid, 'source_name', 'Ladder', 'bundle_id', bundle, 'activity', 'traditionalStrengthTraining',
    'start', now() - make_interval(mins => ago), 'end', now() - make_interval(mins => ago - mins), 'user_entered', entered,
    'energy_kcal', 310,
    'hr_samples', case when hr then 600 end, 'hr_minutes', case when hr then mins end,
    'hr_min', case when hr then 92 end, 'hr_avg', case when hr then 128 end, 'hr_max', case when hr then 161 end));
$$;
create function pg_temp.score_of(w uuid) returns text language sql as $$
  select status || ' ' || total || ' ' || array_to_string(categories, ',') from public.workout_scores where session_id = w;
$$;
grant execute on all functions in schema pg_temp to authenticated;

set local role authenticated;
select pg_temp.as_user('a');

-- A watch-backed Ladder workout ------------------------------------------------------------------------
insert into ids select 'w1', session_id from public.import_health_workout(pg_temp.rec('HK-1', 120, 45), 'strength');
select is((select origin || '/' || state || '/' || active_seconds from public.workout_sessions where id = pg_temp.id('w1')),
  'imported/submitted/2700', 'an import becomes a finished, imported workout with its real duration');
select is((select source_name from public.workout_evidence where session_id = pg_temp.id('w1')), 'Ladder', 'it keeps its source');
select ok(pg_temp.score_of(pg_temp.id('w1')) like 'accepted %heart_rate%', 'with watch heart rate it is verified and scored');
select ok((select total from public.workout_scores where session_id = pg_temp.id('w1')) >= 170, 'and earns at least the base');

-- No double counting -------------------------------------------------------------------------------------
select is((select status from public.import_health_workout(pg_temp.rec('HK-1', 120, 45), 'strength')), 'already_recorded',
  'the same record again is answered with the existing workout');
select is((select session_id from public.import_health_workout(pg_temp.rec('HK-1', 120, 45), 'strength')), pg_temp.id('w1'),
  'the very same workout');
select is((select status from public.import_health_workout(pg_temp.rec('HK-2', 115, 40), 'strength')), 'already_recorded',
  'another app''s record of the same session (overlapping) is not a second workout');
select is((select count(*)::int from public.workout_sessions where user_id = '00000000-0000-0000-0000-0000000007a1'), 1,
  'still one workout');

-- A live Squad Six workout recorded at the same time wins.
insert into ids select 'live', (public.start_workout(gen_random_uuid(), 'run', now() - interval '30 minutes')).id;
select public.finish_workout(pg_temp.id('live'), 1, gen_random_uuid(), now() - interval '5 minutes');
select is((select session_id from public.import_health_workout(pg_temp.rec('HK-3', 31, 25), 'run')), pg_temp.id('live'),
  'a record overlapping a live workout returns the live one');

-- Not enough evidence, or not evidence at all ---------------------------------------------------------
insert into ids select 'bare', session_id from public.import_health_workout(pg_temp.rec('HK-4', 600, 40, false), 'strength');
select is(pg_temp.score_of(pg_temp.id('bare')), 'recorded 0 ', 'a record without watch data is kept as personal activity, 0 points');
select ok((select detail -> 'notes' ->> -1 from public.workout_scores where session_id = pg_temp.id('bare')) like 'Imported workouts earn points with heart rate%',
  'and says why');
select throws_ok($$select * from public.import_health_workout(pg_temp.rec('HK-5', 900, 30, true, true), 'walk')$$, 'P0001', 'manual_record',
  'a workout typed into Apple Health by hand is refused');
select throws_ok($$select * from public.import_health_workout(pg_temp.rec('HK-6', 900, 30, true, false, 'com.squadsix.app'), 'walk')$$, 'P0001', 'own_record',
  'Squad Six''s own records are refused');
select throws_ok($$select * from public.import_health_workout(pg_temp.rec('HK-7', 900, 3), 'walk')$$, 'P0001', 'too_short',
  'workouts under 5 minutes are refused');
select throws_ok($$select * from public.import_health_workout(pg_temp.rec('HK-8', 60 * 24 * 9, 40), 'walk')$$, 'P0001', 'too_old',
  'workouts older than a week are refused');
select throws_ok($$select * from public.import_health_workout(pg_temp.rec('HK-9', 900, 40), 'skydiving')$$, 'P0001', 'invalid_activity',
  'unknown activities are refused');

-- Someone else ------------------------------------------------------------------------------------------
select pg_temp.as_user('b');
select throws_ok($$select * from public.import_health_workout(pg_temp.rec('HK-1', 120, 45), 'strength')$$, 'P0001', 'evidence_already_used',
  'a record already backing someone''s workout can''t be imported by another person');
select is(public.health_records_removed(array['HK-1']), 0, 'nobody can withdraw someone else''s workout');

-- Deleted from Apple Health -------------------------------------------------------------------------------
select pg_temp.as_user('a');
select is(public.health_records_removed(array['HK-1']), 1, 'a record deleted from Apple Health is reported');
select is((select state from public.workout_sessions where id = pg_temp.id('w1')), 'abandoned', 'its imported workout is withdrawn');
select is((select coalesce(sum(points), 0)::int from public.points_ledger where source_id = pg_temp.id('w1')), 0,
  'and its points are taken back');

-- Notification preferences ---------------------------------------------------------------------------------
insert into public.notification_preferences (user_id, squad_messages) values ('00000000-0000-0000-0000-0000000007a1', false);
select throws_ok($$insert into public.notification_preferences (user_id) values ('00000000-0000-0000-0000-0000000007b1')$$, '42501', null,
  'nobody can set someone else''s notification preferences');

select * from finish();
rollback;
