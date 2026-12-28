begin;
select plan(47);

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

-- Which squad a workout counts for: the one at the time of the workout, not of the sync -------------------
reset role;
insert into auth.users (id, email) select ('00000000-0000-0000-0000-0000000007' || c || '1')::uuid, 'i' || c || '@example.com' from unnest(array['c', 'd', 'e', 'f']) c;
update public.profile_private set home_timezone = 'UTC' where user_id::text like '00000000-0000-0000-0000-0000000007%';
insert into public.squads (id, name, city, city_id) values
  ('0d000000-0000-0000-0000-000000000d01', 'Import Old', 'x', 5419384),
  ('0d000000-0000-0000-0000-000000000d02', 'Import New', 'x', 5419384);
-- c moved from Old to New 24 hours ago. d joined New 24 hours ago. e left Old 24 hours ago.
insert into public.squad_members (squad_id, user_id, role, joined_at, left_at, left_reason) values
  ('0d000000-0000-0000-0000-000000000d01', '00000000-0000-0000-0000-0000000007c1', 'member', now() - interval '20 days', now() - interval '24 hours', 'left'),
  ('0d000000-0000-0000-0000-000000000d02', '00000000-0000-0000-0000-0000000007c1', 'member', now() - interval '24 hours', null, null),
  ('0d000000-0000-0000-0000-000000000d02', '00000000-0000-0000-0000-0000000007d1', 'member', now() - interval '24 hours', null, null),
  ('0d000000-0000-0000-0000-000000000d01', '00000000-0000-0000-0000-0000000007e1', 'member', now() - interval '20 days', now() - interval '24 hours', 'left');
create function pg_temp.squad_of(w uuid) returns text language sql as $$
  select coalesce((select q.name from public.squads q where q.id = s.squad_id), 'none') || '/' ||
         coalesce((select string_agg(distinct coalesce((select q.name from public.squads q where q.id = l.squad_id), 'none'), ',')
                   from public.points_ledger l where l.source_id = s.id), 'no points')
  from public.workout_sessions s where s.id = w $$;
-- What the server stored, read past the owner-only rules.
create function pg_temp.stored(w uuid) returns text language sql security definer as $$
  select coalesce(string_agg(external_record_id || ' ' || coalesce(active_seconds::text, '-'), ','), 'nothing') from public.workout_evidence where session_id = w $$;
grant execute on all functions in schema pg_temp to authenticated;
set local role authenticated;

select pg_temp.as_user('c');
insert into ids select 'c-old', session_id from public.import_health_workout(pg_temp.rec('HK-C1', 60 * 48, 45), 'strength');
insert into ids select 'c-new', session_id from public.import_health_workout(pg_temp.rec('HK-C2', 60 * 3, 45), 'strength');
insert into ids select 'c-across', session_id from public.import_health_workout(pg_temp.rec('HK-C3', 60 * 24 + 20, 45), 'strength');
select pg_temp.as_user('d');
insert into ids select 'd-before', session_id from public.import_health_workout(pg_temp.rec('HK-D1', 60 * 48, 45), 'strength');
select pg_temp.as_user('e');
insert into ids select 'e-member', session_id from public.import_health_workout(pg_temp.rec('HK-E1', 60 * 48, 45), 'strength');
insert into ids select 'e-after', session_id from public.import_health_workout(pg_temp.rec('HK-E2', 60 * 3, 45), 'strength');
reset role;
select is(pg_temp.squad_of(pg_temp.id('c-old')), 'Import Old/Import Old', 'moved squads, then synced: an old workout counts for the squad of that day');
select is(pg_temp.squad_of(pg_temp.id('c-new')), 'Import New/Import New', 'a workout since the move counts for the new squad');
select is(pg_temp.squad_of(pg_temp.id('c-across')), 'Import Old/Import Old', 'a workout belongs to the squad it was started in');
select is(pg_temp.squad_of(pg_temp.id('d-before')), 'none/none', 'a workout from before joining gives the squad nothing');
select is(pg_temp.squad_of(pg_temp.id('e-member')), 'Import Old/Import Old', 'left, then synced: the squad keeps what was trained for it');
select is(pg_temp.squad_of(pg_temp.id('e-after')), 'none/none', 'and gets nothing from later workouts');

-- The same for a workout started offline and synced after moving.
update public.squad_members set left_at = now() - interval '1 hour' where user_id = '00000000-0000-0000-0000-0000000007c1' and left_at is not null;
update public.squad_members set joined_at = now() - interval '1 hour' where user_id = '00000000-0000-0000-0000-0000000007c1' and left_at is null;
set local role authenticated;
select pg_temp.as_user('c');
insert into ids select 'c-offline', (public.start_workout(gen_random_uuid(), 'strength', now() - interval '2 hours')).id;
reset role;
select is(pg_temp.squad_of(pg_temp.id('c-offline')), 'Import Old/no points', 'an offline start counts for the squad at the start');
delete from public.workout_sessions where id = pg_temp.id('c-offline');
set local role authenticated;
insert into ids select 'c-live', (public.start_workout(gen_random_uuid(), 'strength')).id;
reset role;
select is(pg_temp.squad_of(pg_temp.id('c-live')), 'Import New/no points', 'a normal start counts for the current one');
-- Joined a moment ago, with a phone whose clock runs half a minute slow.
delete from public.workout_sessions where id = pg_temp.id('c-live');
update public.squad_members set left_at = now() where user_id = '00000000-0000-0000-0000-0000000007c1' and left_at is not null;
update public.squad_members set joined_at = now() where user_id = '00000000-0000-0000-0000-0000000007c1' and left_at is null;
set local role authenticated;
insert into ids select 'c-slow', (public.start_workout(gen_random_uuid(), 'strength', now() - interval '30 seconds')).id;
reset role;
select is(pg_temp.squad_of(pg_temp.id('c-slow')), 'Import New/no points', 'a slow phone clock doesn''t cost a new member their squad');

-- The record's own active time (without pauses) ----------------------------------------------------------
set local role authenticated;
select pg_temp.as_user('f');
insert into ids select 'f-paused', session_id from public.import_health_workout(pg_temp.rec('HK-F1', 60 * 30, 60) || '{"active_s": 2400}', 'run');
insert into ids select 'f-plain', session_id from public.import_health_workout(pg_temp.rec('HK-F2', 60 * 35, 60), 'run');
insert into ids select 'f-long', session_id from public.import_health_workout(pg_temp.rec('HK-F3', 60 * 40, 60) || '{"active_s": 9999}', 'run');
select is(pg_temp.stored(pg_temp.id('f-paused')), 'HK-F1 2400', 'the record''s active time is stored');
select is((select active_seconds from public.workout_sessions where id = pg_temp.id('f-paused')), 3600, 'v1 keeps its own time rule');
select is(pg_temp.stored(pg_temp.id('f-plain')), 'HK-F2 -', 'an app version that doesn''t send it still works');
select is(pg_temp.stored(pg_temp.id('f-long')), 'HK-F3 3600', 'it is never longer than the record');
select throws_ok($$select * from public.import_health_workout(pg_temp.rec('HK-F4', 60 * 45, 60) || '{"active_s": 0}', 'run')$$, 'P0001', 'invalid_evidence', 'no active time at all is refused');
select throws_ok($$select * from public.import_health_workout(pg_temp.rec('HK-F5', 60 * 45, 60) || '{"active_s": "long"}', 'run')$$, 'P0001', 'invalid_evidence', 'nonsense is refused');

-- Records that arrive late ----------------------------------------------------------------------------------
reset role;
-- f's own workouts, recorded live with the timer only: 3 days ago (an hour) and 8 days ago.
insert into public.workout_sessions (id, user_id, client_session_id, activity, state, started_at, ended_at, active_seconds, home_timezone, local_date)
select ('0f000000-0000-0000-0000-00000000000' || n)::uuid, '00000000-0000-0000-0000-0000000007f1', gen_random_uuid(), 'strength', 'submitted',
       now() - d * interval '1 day', now() - d * interval '1 day' + interval '1 hour', 3600, 'UTC', ((now() - d * interval '1 day') at time zone 'UTC')::date
from (values (1, 3), (2, 8), (3, 4), (4, 5), (5, 6)) x (n, d);
set local role authenticated;
select is(pg_temp.score_of('0f000000-0000-0000-0000-000000000001'), null, 'nothing is confirmed yet');
select is((public.attach_workout_evidence('0f000000-0000-0000-0000-000000000001', pg_temp.rec('HK-L1', 60 * 72, 60) || '{"active_s": 3000}')).active_seconds, 3000,
  'a record that syncs three days later is attached, with its active time');
select ok(pg_temp.score_of('0f000000-0000-0000-0000-000000000001') like 'accepted %heart_rate%', 'and the workout is scored with it');
select throws_ok($$select public.attach_workout_evidence('0f000000-0000-0000-0000-000000000002', pg_temp.rec('HK-L2', 60 * 24 * 8, 60))$$, 'P0001', 'evidence_window_closed',
  'after seven days it is too late');
select is((select status || ' ' || session_id from public.import_health_workout(pg_temp.rec('HK-L3', 60 * 96, 60), 'strength')),
  'already_recorded 0f000000-0000-0000-0000-000000000003', 'importing a record of a workout I already have answers with that one');
select is(pg_temp.stored('0f000000-0000-0000-0000-000000000003'), 'HK-L3 -', 'and attaches the record to it');
select is((select status from public.import_health_workout(pg_temp.rec('HK-L4', 60 * 96, 60), 'strength')) || ' ' || pg_temp.stored('0f000000-0000-0000-0000-000000000003'),
  'already_recorded HK-L3 -', 'a second app''s record of it changes nothing');
-- A record of two hours, of which half an hour is inside the hour's workout: heart rate from outside doesn't count.
select is((select status from public.import_health_workout(pg_temp.rec('HK-L5', 60 * 24 * 5 + 90, 120), 'strength')), 'already_recorded', 'half of the shorter one is the same workout');
select is((select value from public.workout_metrics where session_id = '0f000000-0000-0000-0000-000000000004' and metric = 'hr_coverage'), 0.5,
  'heart rate outside the workout confirms nothing');
select is((select status from public.import_health_workout(pg_temp.rec('HK-L6', 60 * 24 * 6 + 40, 60), 'strength')) || ' ' || pg_temp.stored('0f000000-0000-0000-0000-000000000005'),
  'imported nothing', 'less overlap than half stays a workout of its own');
select pg_temp.as_user('a');

-- Notification preferences ---------------------------------------------------------------------------------
insert into public.notification_preferences (user_id, squad_messages) values ('00000000-0000-0000-0000-0000000007a1', false);
select throws_ok($$insert into public.notification_preferences (user_id) values ('00000000-0000-0000-0000-0000000007b1')$$, '42501', null,
  'nobody can set someone else''s notification preferences');

select * from finish();
rollback;
