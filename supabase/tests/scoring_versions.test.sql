begin;
select plan(46);

-- A workout is paid under one rule version, once, whatever happens to the versions afterwards
-- (20261223010000_scoring_one_history.sql). The parallel version of these checks is scripts/scoring-concurrency.sh.

-- The hourly job may already have closed the seasons used here. Reopened inside this test only (rolled back).
update public.competition_periods set finalized_at = null;

insert into auth.users (id, email)
select ('00000000-0000-0000-0000-0000000009' || n)::uuid, 'version' || n || '@example.com'
from unnest(array['a0', 'b0', 'c0', 'd0']) n;

create function pg_temp.uid(c text) returns uuid language sql as $$ select ('00000000-0000-0000-0000-0000000009' || c)::uuid $$;
create function pg_temp.wid(n int) returns uuid language sql as $$ select ('90000000-0000-0000-0000-0000000000' || lpad(n::text, 2, '0'))::uuid $$;
-- An hour of yoga with a watch's heart rate: 225 points under v1. Inserting its metrics scores the day.
create function pg_temp.workout(n int, who text, at timestamptz, tz text default 'UTC') returns void language plpgsql as $$
begin
  insert into public.workout_sessions (id, user_id, client_session_id, activity, state, started_at, ended_at, active_seconds, home_timezone, local_date, origin)
  values (pg_temp.wid(n), pg_temp.uid(who), gen_random_uuid(), 'yoga', 'submitted', at, at + interval '1 hour', 3600, tz, (at at time zone tz)::date, 'imported');
  insert into public.workout_evidence (session_id, provider, external_record_id, source_bundle_id, started_at, ended_at, overlap, hr_samples, hr_minutes, hr_min, hr_avg, hr_max)
  values (pg_temp.wid(n), 'healthkit', 'HK-V' || n, 'com.example', at, at + interval '1 hour', 1, 500, 58, 80, 110, 140);
  insert into public.workout_metrics (session_id, metric, value, source, provenance)
  values (pg_temp.wid(n), 'platform_overlap', 1, 'healthkit', 'synced'), (pg_temp.wid(n), 'hr_coverage', 0.97, 'healthkit', 'synced');
end $$;
create function pg_temp.score(n int) returns void language sql as $$
  select public.score_day(s.user_id, s.local_date) from public.workout_sessions s where s.id = pg_temp.wid(n) $$;
create function pg_temp.pts(n int) returns int language sql as $$
  select coalesce(sum(points), 0)::int from public.points_ledger where source_type = 'workout' and source_id = pg_temp.wid(n) $$;
create function pg_temp.ver(n int) returns text language sql as $$
  select rule_version from public.workout_scores where session_id = pg_temp.wid(n) $$;
set constraints all immediate;

select public.set_scoring_active('v1', '2026-05-01');
insert into public.scoring_rule_versions (version, config)
select 'v2', jsonb_set(config, '{base}', '100') from public.scoring_rule_versions where version = 'v1';

select pg_temp.workout(1, 'a0', '2026-06-01 10:00+00');
select is(pg_temp.pts(1), 225, 'a workout is paid under v1');
select pg_temp.score(1), pg_temp.score(1);
select is((select count(*)::int from public.points_ledger where source_id = pg_temp.wid(1)), 1, 'scoring it again writes nothing');

-- Off means off, and on again starts from now ------------------------------------------------------------
select lives_ok($$select public.set_scoring_active('v1', null)$$, 'the only version can be switched off');
select pg_temp.workout(2, 'a0', '2026-06-03 10:00+00');
select is(pg_temp.ver(2), null, 'nothing is scored while scoring is off');
delete from public.workout_metrics where session_id = pg_temp.wid(1) and metric = 'hr_coverage';
select pg_temp.score(1);
select is(pg_temp.pts(1), 225, 'and nothing is re-scored either, even when its evidence changes');
insert into public.workout_metrics (session_id, metric, value, source, provenance) values (pg_temp.wid(1), 'hr_coverage', 0.97, 'healthkit', 'synced');
select throws_ok($$select public.set_scoring_active('v1', '2026-05-01')$$, 'P0001', 'start_is_in_the_past',
  'switching on again cannot reach back over workouts that exist');
select lives_ok($$select public.set_scoring_active('v1', now())$$, 'it can start again from now');
select pg_temp.score(1), pg_temp.score(2);
select is(pg_temp.pts(1), 225, 'a workout paid before the break keeps exactly its points');
select is(pg_temp.pts(2), 0, 'a workout from the break is not paid afterwards');

-- Back to v1 from May, for the rest of this file. Only a test may do this, with the guard off.
alter table public.scoring_rule_versions disable trigger user;
update public.scoring_rule_versions set active_from = '2026-05-01' where version = 'v1';
alter table public.scoring_rule_versions enable trigger user;

-- A version is fixed once it has judged a workout -----------------------------------------------------------
select throws_ok($$select public.set_scoring_active('v2', '2026-05-15')$$, 'P0001', 'start_is_in_the_past',
  'a new version cannot start before workouts that exist');
select throws_ok($$insert into public.scoring_rule_versions (version, config, active_from) values ('v3', '{}', '2026-05-15')$$,
  'P0001', 'start_is_in_the_past', 'nor be added with such a date');
select throws_ok($$select public.set_scoring_active('v1', now() + interval '1 day')$$, 'P0001', 'rule_version_in_use',
  'a version that has judged workouts cannot be moved');
select throws_ok($$update public.scoring_rule_versions set config = jsonb_set(config, '{base}', '999') where version = 'v1'$$,
  'P0001', 'rule_version_in_use', 'nor changed');
select lives_ok($$update public.scoring_rule_versions set config = jsonb_set(config, '{base}', '100') where version = 'v2'$$,
  'a version nobody was judged by can still be edited');

-- The defect: v2 backdated over a paid workout, straight in the table with the guard off ----------------------------
alter table public.scoring_rule_versions disable trigger user;
update public.scoring_rule_versions set active_from = '2026-05-15' where version = 'v2';
select pg_temp.score(1);
select is(pg_temp.pts(1), 225, 'a backdated version does not pay the workout again');
select is(pg_temp.ver(1), 'v1', 'the workout keeps the version that judged it');
select pg_temp.workout(3, 'a0', '2026-06-01 18:00+00');
select is(pg_temp.ver(3), 'v1', 'a late import is judged by the version its day was judged by');
select is(pg_temp.pts(1) + pg_temp.pts(3), 338, 'as the second workout of that day: 225 + 113');
select public.review_workout(pg_temp.wid(1), 'rejected', 'Reviewed after the switch', 'Test');
select is(pg_temp.pts(1), 0, 'a review still works after a version change');
select public.review_workout(pg_temp.wid(1), 'accepted', 'Second look', 'Test');
select is(pg_temp.pts(1), 225, 'and can be reversed, to exactly the same points');
select is((select count(*)::int from public.points_ledger where source_id = pg_temp.wid(1) and kind = 'award'), 1, 'with a single award');

-- The right way to change version: from a date with no workouts yet ----------------------------------------------------
update public.scoring_rule_versions set active_from = '2026-06-10' where version = 'v2';
alter table public.scoring_rule_versions enable trigger user;
select pg_temp.workout(4, 'a0', '2026-06-12 10:00+00');
select is(pg_temp.ver(4) || ' ' || pg_temp.pts(4), 'v2 155', 'a workout after the switch is judged by v2');
select pg_temp.score(1);
select is(pg_temp.pts(1), 225, 'one from before it is untouched');
select throws_ok($$select public.set_scoring_active('v2', null)$$, 'P0001', 'older_version_would_take_over',
  'switching the new version off cannot silently bring the old rules back');

-- One version for an athlete's whole day, in whatever order its workouts arrive. In Denver v2 starts at 18:00.
select pg_temp.workout(5, 'b0', '2026-06-09 20:00+00', 'America/Denver');
select pg_temp.workout(6, 'b0', '2026-06-10 01:00+00', 'America/Denver');
select is(pg_temp.ver(5) || pg_temp.ver(6), 'v1v1', 'a day that began under v1 stays v1');
select pg_temp.workout(8, 'c0', '2026-06-10 01:00+00', 'America/Denver');
select pg_temp.workout(7, 'c0', '2026-06-09 20:00+00', 'America/Denver');
select is(pg_temp.ver(7) || pg_temp.ver(8), 'v1v1', 'also when the later workout arrives first');
select is((select sum(points)::int from public.points_ledger where user_id = pg_temp.uid('c0')),
          (select sum(points)::int from public.points_ledger where user_id = pg_temp.uid('b0')), 'and the day is worth the same');
-- History from before this rule may hold a day judged by two versions. Each workout keeps its own.
update public.workout_scores set rule_version = 'v2' where session_id = pg_temp.wid(8);
select pg_temp.score(8);
select is(pg_temp.ver(7) || pg_temp.ver(8), 'v1v2', 'a day already judged by two versions is left that way');
select pg_temp.workout(9, 'b0', '2026-06-10 15:00+00', 'America/Denver');
select is(pg_temp.ver(9), 'v2', 'the next local day is v2');

-- A record withdrawn from Apple Health goes back to zero in one row, even with rows from two versions -------------------
select pg_temp.workout(10, 'd0', now() - interval '5 hours');
insert into public.points_ledger (user_id, season, local_date, source_type, source_id, rule_version, kind, revision, points, reason)
select user_id, season, local_date, source_type, source_id, 'v1', 'adjustment', 1, -25, 'version-test'
from public.points_ledger where source_id = pg_temp.wid(10);
select pg_temp.score(10);
select is(pg_temp.pts(10), 155, 'rows paid under another version count when the workout is re-scored');
select set_config('request.jwt.claims', json_build_object('sub', pg_temp.uid('d0'), 'role', 'authenticated')::text, true);
select is(public.health_records_removed(array['HK-V10']), 1, 'the athlete withdraws the record');
select is(pg_temp.pts(10), 0, 'and exactly what was paid is taken back');
select is((select count(*)::int from public.points_ledger where source_id = pg_temp.wid(10)), 4, 'with one row');

-- A closed season is closed ----------------------------------------------------------------------------------------------
select throws_ok($$select public.correct_workout_points(pg_temp.wid(4), 0, 'Proven not to be a workout', 'Ann', 'Ben')$$,
  'P0001', 'season_is_open', 'while a season is open, a review is the way to change points');
update public.competition_periods set finalized_at = now() where id = '2026-summer';
delete from public.workout_metrics where session_id = pg_temp.wid(4) and metric = 'hr_coverage';
select pg_temp.score(4);
select is(pg_temp.pts(4), 155, 'nothing re-scores a closed season');
select throws_ok($$select public.review_workout(pg_temp.wid(4), 'rejected', 'Too late', 'Test')$$, 'P0001', 'season_closed',
  'a review says so instead of quietly doing nothing');
select throws_ok($$select public.correct_workout_points(pg_temp.wid(4), 0, 'Proven not to be a workout', 'Ann', ' ann ')$$,
  'P0001', 'two_people_required', 'one person alone cannot correct it');
select lives_ok($$select public.correct_workout_points(pg_temp.wid(4), 0, 'Proven not to be a workout', 'Ann', 'Ben')$$, 'two people can');
select is(pg_temp.pts(4), 0, 'the correction adds a row');
select is((select before_points || '>' || after_points || ' ' || requested_by || '+' || approved_by from public.points_corrections), '155>0 Ann+Ben',
  'and keeps who, why and how much');
select throws_ok($$select public.correct_workout_points(pg_temp.wid(4), 0, 'Proven not to be a workout', 'Ann', 'Ben')$$,
  'P0001', 'invalid_correction', 'repeating it changes nothing');
select throws_ok($$select public.correct_workout_points(pg_temp.wid(2), 200, 'Was never scored at all', 'Ann', 'Ben')$$,
  'P0001', 'nothing_to_correct', 'a workout that was never judged cannot be given points this way');

-- The database refuses what the code should never try ---------------------------------------------------------------------
select throws_ok($$insert into public.points_ledger (user_id, season, local_date, source_type, source_id, rule_version, kind, points, reason)
  values (pg_temp.uid('a0'), 2026, '2026-06-01', 'workout', pg_temp.wid(1), 'v2', 'award', 155, 'second award')$$, '23505', null,
  'a second award under another version');
select throws_ok($$update public.points_ledger set points = 999 where source_id = pg_temp.wid(1)$$, 'P0001', 'ledger_is_append_only', 'editing a ledger row');
select throws_ok($$delete from public.points_ledger where source_id = pg_temp.wid(1)$$, 'P0001', 'ledger_is_append_only', 'deleting one');

set local role authenticated;
select throws_ok($$select * from public.points_corrections$$, '42501', null, 'athletes cannot read corrections');
reset role;

select * from finish();
rollback;
