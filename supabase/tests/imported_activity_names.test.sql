begin;
select plan(11);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000008a1', 'na@example.com'),
  ('00000000-0000-0000-0000-0000000008b1', 'nb@example.com');
update public.profile_private set home_timezone = 'UTC'
  where user_id in ('00000000-0000-0000-0000-0000000008a1', '00000000-0000-0000-0000-0000000008b1');
insert into public.squads (id, name, city) values ('8a000000-0000-0000-0000-000000000001', 'Names Test', 'x');
-- Members since yesterday: a workout from before joining doesn't count for the squad (20261223030000).
insert into public.squad_members (squad_id, user_id, role, joined_at) values
  ('8a000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-0000000008a1', 'captain', now() - interval '1 day'),
  ('8a000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-0000000008b1', 'member', now() - interval '1 day');
set constraints all immediate;

create function pg_temp.rec(rid text, activity text, ago int) returns jsonb language sql as $$
  select jsonb_build_object('provider', 'healthkit', 'id', rid, 'source_name', 'Apple Watch', 'device_name', 'Apple Watch',
    'bundle_id', 'com.apple.health', 'activity', activity, 'start', now() - make_interval(mins => ago),
    'end', now() - make_interval(mins => ago - 40), 'user_entered', false,
    'hr_samples', 500, 'hr_minutes', 40, 'hr_min', 90, 'hr_avg', 140, 'hr_max', 170);
$$;
grant execute on all functions in schema pg_temp to authenticated;

select is(public.platform_activity_name('healthkit', 'basketball'), 'Basketball', 'known codes have a readable name');
select is(public.platform_activity_name('healthkit', 'functionalStrengthTraining'), 'Functional Strength Training', 'strength types keep their kind');
select is(public.platform_activity_name('healthkit', 'someNewSport'), 'Some New Sport', 'unknown codes become words, never "Other"');
select is(public.platform_activity_name('healthkit', 'other'), null, 'the platform''s own "other" adds nothing');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000008a1"}', true);
create temp table w as select session_id from public.import_health_workout(pg_temp.rec('HK-N1', 'basketball', 200), 'other');
select is((select activity || '/' || source_activity || '/' || activity_name from public.workout_sessions where id = (select session_id from w)),
  'other/basketball/Basketball', 'an imported basketball game keeps its scoring activity and shows as Basketball');

create temp table r as select session_id from public.import_health_workout(pg_temp.rec('HK-N2', 'running', 100), 'run');
select is((select activity_name from public.workout_sessions where id = (select session_id from r)), 'Run', 'an imported run is a Run');

-- A live workout the athlete named stays as they named it, even when a watch record is attached.
reset role;
insert into public.workout_sessions (id, user_id, client_session_id, activity, state, started_at, ended_at, active_seconds, home_timezone, local_date)
values ('8b000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-0000000008a1', gen_random_uuid(), 'strength', 'submitted',
        now() - interval '30 hours', now() - interval '29 hours', 3600, 'UTC', (now() - interval '30 hours')::date);
insert into public.workout_evidence (session_id, provider, external_record_id, source_bundle_id, activity, started_at, ended_at, overlap)
values ('8b000000-0000-0000-0000-000000000001', 'healthkit', 'HK-N3', 'com.apple.health', 'functionalStrengthTraining',
        now() - interval '30 hours', now() - interval '29 hours', 1);
select is((select activity_name from public.workout_sessions where id = '8b000000-0000-0000-0000-000000000001'), null,
  'a live Gym workout is not renamed by its watch record');

-- Teammates see the name in squad activity (still a summary only).
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000008b1"}', true);
select is((select activity_name from public.squad_activity() where session_id = (select session_id from w)), 'Basketball',
  'teammates see Basketball too');

-- Nobody writes names by hand.
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000008a1"}', true);
select throws_ok($$update public.workout_sessions set activity_name = 'Marathon' where user_id = '00000000-0000-0000-0000-0000000008a1'$$,
  '42501', null, 'athletes cannot rename their workouts');
select throws_ok($$insert into public.platform_activity_types values ('healthkit', 'x', 'X')$$, '42501', null, 'athletes cannot add activity types');
select ok((select count(*) from public.platform_activity_types) > 50, 'signed-in athletes can read the list');

select * from finish();
rollback;
