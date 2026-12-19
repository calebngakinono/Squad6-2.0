begin;
select plan(34);

-- Squad commitments and custom rules (supabase/migrations/*_squad_commitments.sql).
-- A captains Commit Squad; B is a member; C is outside; M moderates.
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-000000000a61', 'ca@example.com'),
  ('00000000-0000-0000-0000-000000000b61', 'cb@example.com'),
  ('00000000-0000-0000-0000-000000000c61', 'cc@example.com'),
  ('00000000-0000-0000-0000-000000000f61', 'cm@example.com');
update public.profile_private set home_timezone = 'UTC' where user_id::text like '00000000-0000-0000-0000-000000000%61';
insert into public.moderators (user_id) values ('00000000-0000-0000-0000-000000000f61');
insert into public.squads (id, name, city, city_id) values ('0c000000-0000-0000-0000-000000000c61', 'Commit Squad', 'x', 5419384);
insert into public.squad_members (squad_id, user_id, role) values
  ('0c000000-0000-0000-0000-000000000c61', '00000000-0000-0000-0000-000000000a61', 'captain'),
  ('0c000000-0000-0000-0000-000000000c61', '00000000-0000-0000-0000-000000000b61', 'member');

create function pg_temp.as_user(c text) returns void language sql as $$
  select set_config('request.jwt.claims',
    json_build_object('sub', '00000000-0000-0000-0000-000000000' || c || '61', 'role', 'authenticated')::text, true);
$$;
create function pg_temp.uid(c text) returns uuid language sql as $$ select ('00000000-0000-0000-0000-000000000' || c || '61')::uuid $$;
create function pg_temp.seen(c text) returns int language sql security definer as $$
  select commitments_version from public.squad_members where user_id = pg_temp.uid(c) and left_at is null
$$;
create function pg_temp.pushes(c text) returns int language sql security definer as $$
  select count(*)::int from public.notification_outbox where user_id = pg_temp.uid(c) and kind = 'commitments'
$$;
grant execute on all functions in schema pg_temp to authenticated;
-- The points ledger before anything below runs: commitments must never touch it.
create temp table before_points as select count(*) as n, coalesce(sum(total), 0) as total from public.workout_scores;
grant select on before_points to authenticated;

set local role authenticated;

-- 1. Only the captain sets them ------------------------------------------------------------------------
select pg_temp.as_user('b');
select throws_ok($$select public.set_squad_commitments(4, '{}', '{}', '{}', null, false, '{}', null)$$, 'P0001', 'not_captain',
  'a member can''t set the squad''s commitments');
select throws_ok($$insert into public.squad_rules (squad_id, kind, body) values ('0c000000-0000-0000-0000-000000000c61', 'rule', 'Sneaky rule')$$,
  '42501', null, 'nobody writes rules directly');

select pg_temp.as_user('a');
select is(public.set_squad_commitments(4, '{1,3,5}', '{6}', '{7}', ' Mornings before work ', true,
  array['Complete four workouts each week.', 'Saturday is our group workout.', ' ', 'saturday is our group workout.'],
  'Whoever misses their commitment organizes our next group activity.'), 1, 'the first commitments are version 1');
select is((select weekly_workouts::int from public.squad_commitments where squad_id = '0c000000-0000-0000-0000-000000000c61'), 4, 'weekly expectation saved');
select is((select schedule from public.squad_commitments where squad_id = '0c000000-0000-0000-0000-000000000c61'), 'Mornings before work', 'schedule trimmed');
select is((select array_agg(body order by position) from public.squad_rules where kind = 'rule' and squad_id = '0c000000-0000-0000-0000-000000000c61'),
  array['Complete four workouts each week.', 'Saturday is our group workout.'], 'blank and repeated rules are dropped, order kept');
select is((select count(*)::int from public.squad_rules where kind = 'consequence'), 1, 'one voluntary consequence');
select throws_ok($$select public.set_squad_commitments(4, '{}', '{}', '{}', null, false, array['one rule', 'two rules', 'three rules', 'four rules', 'five rules', 'six rules'], null)$$,
  'P0001', 'too_many_rules', 'at most five rules');
select throws_ok($$select public.set_squad_commitments(4, '{}', '{6}', '{6}', null, false, '{}', null)$$,
  '23514', null, 'a day can''t be both a group day and a rest day');
select is(pg_temp.seen('a'), 1, 'the captain agrees to what they wrote');
select is(pg_temp.seen('b'), 0, 'members haven''t agreed yet');
select is(pg_temp.pushes('b'), 1, 'and are told about it');
select is(pg_temp.pushes('a'), 0, 'the captain isn''t told about their own change');

-- 2. Anyone signed in sees them before joining -------------------------------------------------------------
select pg_temp.as_user('c');
select is((select weekly_workouts::int from public.squad_commitments where squad_id = '0c000000-0000-0000-0000-000000000c61'), 4,
  'someone outside the squad can read its commitments (before joining)');
select is((select count(*)::int from public.squad_rules where squad_id = '0c000000-0000-0000-0000-000000000c61'), 3, 'and its rules');
select throws_ok($$select public.acknowledge_squad_commitments(1)$$, 'P0001', 'not_in_squad', 'only members agree');

-- 3. Agreeing ----------------------------------------------------------------------------------------
select pg_temp.as_user('b');
select throws_ok($$select public.acknowledge_squad_commitments(2)$$, 'P0001', 'commitments_changed', 'agreeing to a version that isn''t current is refused');
select lives_ok($$select public.acknowledge_squad_commitments(1)$$, 'a member agrees to the current version');
select is(pg_temp.seen('b'), 1, 'and it is recorded');

-- 4. Material and other changes ----------------------------------------------------------------------
select pg_temp.as_user('a');
select is(public.set_squad_commitments(4, '{1,2,5}', '{6}', '{7}', 'Evenings', true,
  array['Saturday is our group workout.', 'Complete four workouts each week.'],
  'Whoever misses their commitment organizes our next group activity.'), 1,
  'changing days, schedule or the order of rules isn''t material: same version');
select is(pg_temp.seen('b'), 1, 'so nobody is asked to agree again');
select is(pg_temp.pushes('b'), 2, 'but members are still told');
select is(public.set_squad_commitments(4, '{1,2,5}', '{6}', '{7}', 'Evenings', true,
  array['Saturday is our group workout.', 'Complete four workouts each week.', 'Let the squad know when you are unavailable.'],
  'Whoever misses their commitment organizes our next group activity.'), 2, 'a new rule is material: version 2');
select ok(pg_temp.seen('b') < 2, 'members are asked to agree to the new version');

-- 5. Reporting and moderation ------------------------------------------------------------------------
select pg_temp.as_user('c');
select lives_ok($$select public.report_squad_rule((select id from public.squad_rules where kind = 'consequence'), 'Feels like pressure')$$,
  'anyone who can see a rule can report it');
select lives_ok($$select public.report_squad_rule((select id from public.squad_rules where kind = 'consequence'), 'again')$$, 'reporting twice is harmless');
select pg_temp.as_user('f');
select is((select report_count from public.mod_reports() where kind = 'squad_rule'), 1, 'it reaches the moderation page once');
select is((select squad_rules from public.mod_overview()), 1, 'and the moderation counts');
select lives_ok($$select public.mod_remove_content('squad_rule', (select id from public.squad_rules where kind = 'consequence'), 'test')$$,
  'a moderator can remove a rule');
select pg_temp.as_user('b');
select is((select count(*)::int from public.squad_rules where kind = 'consequence'), 0, 'a removed rule is gone for everyone');

-- 6. The word filter applies --------------------------------------------------------------------------
reset role;
insert into public.blocked_terms (term) values ('badword') on conflict do nothing;
set local role authenticated;
select pg_temp.as_user('a');
select throws_ok($$select public.set_squad_commitments(4, '{}', '{}', '{}', null, false, array['No badword here'], null)$$,
  'P0001', 'content_not_allowed', 'rules pass the word filter');

-- 7. Reminders -----------------------------------------------------------------------------------------
reset role;
delete from public.notification_outbox where kind = 'commitments';
-- Saturday 19 Dec 2026 08:05 UTC is a group day (6).
select public.queue_scheduled_notifications('2026-12-19 08:05+00');
select is((select count(*)::int from public.notification_outbox where user_id = pg_temp.uid('b') and dedupe_key like 'commit-group:%'), 1,
  'group-day reminder on the morning of a group day');
insert into public.notification_preferences (user_id, commitments) values (pg_temp.uid('a'), false) on conflict (user_id) do update set commitments = false;
select public.queue_scheduled_notifications('2026-12-26 08:05+00');
select is((select count(*)::int from public.notification_outbox where user_id = pg_temp.uid('a') and dedupe_key like 'commit-group:%2026-12-26%'), 0,
  'a member who turned commitment reminders off gets none');

-- 8. Never touches points -----------------------------------------------------------------------------
select is((select count(*) || '/' || coalesce(sum(total), 0) from public.workout_scores), (select n || '/' || total from before_points),
  'nothing about commitments changes any score');

select * from finish();
rollback;
