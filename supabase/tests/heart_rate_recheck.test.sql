begin;
select plan(14);

-- A record that arrived without heart rate (Apple Health's heart-rate access was off), then the person turns
-- access on and the phone re-checks it.
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000008a1', 'ha@example.com'),
  ('00000000-0000-0000-0000-0000000008b1', 'hb@example.com');
update public.profile_private set home_timezone = 'UTC'
  where user_id in ('00000000-0000-0000-0000-0000000008a1', '00000000-0000-0000-0000-0000000008b1');
select public.set_scoring_active('v1', '2026-01-01');
set constraints all immediate;

create temp table ids (k text primary key, id uuid);
grant all on ids to authenticated;
create function pg_temp.id(key text) returns uuid language sql as $$ select id from ids where k = key $$;
create function pg_temp.as_user(c text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-0000000008' || c || '1', 'role', 'authenticated')::text, true);
$$;
-- A watch soccer record, `ago` minutes ago lasting `mins`, with no heart rate.
create function pg_temp.rec(rid text, ago int, mins int) returns jsonb language sql as $$
  select jsonb_build_object(
    'provider', 'healthkit', 'id', rid, 'source_name', 'Apple Watch', 'bundle_id', 'com.apple.health.X', 'device_name', 'Apple Watch',
    'activity', 'soccer', 'start', now() - make_interval(mins => ago), 'end', now() - make_interval(mins => ago - mins),
    'user_entered', false, 'energy_kcal', 1300);
$$;
create function pg_temp.hr(rid text, mins int) returns jsonb language sql as $$
  select jsonb_build_object('provider', 'healthkit', 'id', rid, 'hr_samples', 900, 'hr_minutes', mins, 'hr_min', 88, 'hr_avg', 151, 'hr_max', 186);
$$;
create function pg_temp.score_of(w uuid) returns text language sql as $$
  select status || ' ' || total || ' ' || array_to_string(categories, ',') from public.workout_scores where session_id = w;
$$;
grant execute on all functions in schema pg_temp to authenticated;

set local role authenticated;
select pg_temp.as_user('a');

-- The import no longer invents coverage ------------------------------------------------------------------
insert into ids select 'w', session_id from public.import_health_workout(pg_temp.rec('HK-S1', 200, 95), 'other');
select is((select count(*)::int from public.workout_metrics where session_id = pg_temp.id('w') and metric = 'hr_coverage'), 0,
  'a record with no heart rate stores no heart-rate coverage');
select is(pg_temp.score_of(pg_temp.id('w')), 'recorded 0 ', 'and earns no points');
select ok(not exists (select 1 from public.workout_scores s, jsonb_array_elements_text(s.detail -> 'notes') n
  where s.session_id = pg_temp.id('w') and n like 'Heart rate did not count%'),
  'nor claims heart rate was there but too thin');

-- Re-checking ------------------------------------------------------------------------------------------------
select throws_ok($$select public.recheck_workout_heart_rate(pg_temp.id('w'), pg_temp.hr('HK-OTHER', 95))$$, 'P0001', 'evidence_not_found',
  'only for the record that is already attached');
select throws_ok($$select public.recheck_workout_heart_rate(pg_temp.id('w'), jsonb_build_object('provider', 'healthkit', 'id', 'HK-S1', 'hr_samples', 0))$$,
  'P0001', 'invalid_evidence', 'readings are required');
select throws_ok($$select public.recheck_workout_heart_rate(pg_temp.id('w'), pg_temp.hr('HK-S1', 95) || '{"hr_min": 190}')$$,
  'P0001', 'invalid_evidence', 'min, average and max must make sense together');

select pg_temp.as_user('b');
select throws_ok($$select public.recheck_workout_heart_rate(pg_temp.id('w'), pg_temp.hr('HK-S1', 95))$$, 'P0001', 'workout_not_found',
  'nobody can add heart rate to someone else''s workout');

select pg_temp.as_user('a');
select is((select hr_avg from public.recheck_workout_heart_rate(pg_temp.id('w'), pg_temp.hr('HK-S1', 95))), 151.0,
  'the owner adds the heart rate for that record');
select ok(pg_temp.score_of(pg_temp.id('w')) like 'accepted %heart_rate%', 'the workout is rescored and now verified');
select ok((select total from public.workout_scores where session_id = pg_temp.id('w')) >= 170, 'and earns at least the base');
select is((select count(*)::int from public.points_ledger where source_id = pg_temp.id('w') and points > 0), 1, 'one award in the ledger');
select throws_ok($$select public.recheck_workout_heart_rate(pg_temp.id('w'), pg_temp.hr('HK-S1', 95) || '{"hr_avg": 170}')$$,
  'P0001', 'already_has_heart_rate', 'heart rate already stored is never replaced');

-- Too late -------------------------------------------------------------------------------------------------------
insert into ids select 'old', session_id from public.import_health_workout(pg_temp.rec('HK-S2', 60 * 24 * 6, 60), 'other');
reset role;
update public.workout_sessions set started_at = started_at - interval '2 days', ended_at = ended_at - interval '2 days' where id = pg_temp.id('old');
set local role authenticated;
select throws_ok($$select public.recheck_workout_heart_rate(pg_temp.id('old'), pg_temp.hr('HK-S2', 60))$$, 'P0001', 'recheck_window_closed',
  'only within 7 days of the workout');

-- Users still can't write heart rate themselves --------------------------------------------------------------------
select throws_ok($$update public.workout_evidence set hr_avg = 150 where session_id = pg_temp.id('old')$$, '42501', null,
  'the evidence table is not writable directly');

select * from finish();
rollback;
