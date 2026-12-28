begin;
select plan(7);

insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000009a1', 'pick@example.com');
update public.profile_private set home_timezone = 'UTC' where user_id = '00000000-0000-0000-0000-0000000009a1';

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000009a1","role":"authenticated"}', true);

create temp table w as select * from public.start_workout(gen_random_uuid(), 'strength', now(), null, 'calisthenics');
select is((select activity || '/' || activity_name from w), 'strength/Calisthenics',
  'calisthenics is a strength workout shown as Calisthenics');
select is((select count(*)::int from public.start_workout((select client_session_id from w), 'strength', now(), null, 'calisthenics')), 1,
  'a retried start returns the same workout');
select public.cancel_workout((select id from w), 1, gen_random_uuid(), now(), null);

-- Installed builds call it without a variant: unchanged.
create temp table g as select * from public.start_workout(client_session_id => gen_random_uuid(), activity => 'strength');
select is((select activity_name from g), null, 'a strength workout without a variant has no special name');
select public.cancel_workout((select id from g), 1, gen_random_uuid(), now(), null);

select throws_ok($$select public.start_workout(gen_random_uuid(), 'run', now(), null, 'calisthenics')$$, 'P0001', 'invalid_activity',
  'only strength can be calisthenics');
select throws_ok($$select public.start_workout(gen_random_uuid(), 'strength', now(), null, 'Marathon PR')$$, 'P0001', 'invalid_activity',
  'no free-text names');
select throws_ok($$select public.start_workout(gen_random_uuid(), 'calisthenics')$$, 'P0001', 'invalid_activity',
  'calisthenics is not a scoring activity of its own');
select is((select count(*)::int from pg_proc where proname = 'start_workout' and pronamespace = 'public'::regnamespace), 1,
  'start_workout was replaced, not duplicated');

select * from finish();
rollback;
