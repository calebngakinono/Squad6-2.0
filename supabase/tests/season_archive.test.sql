begin;
select plan(33);

-- Start from periods nobody has closed. The hourly job (squadsix-finalize-periods) closes past months and seasons
-- on its own, so on a database that has been up past :17 they are already closed and the results would depend on
-- the clock. Undone with the rest of the test (rollback).
-- Ranked play and titles are switched on for them: that is what this file is about (off by default since 20261223020000).
update public.competition_periods set finalized_at = null, ranked = true, titles = true;
delete from public.season_standings;
delete from public.athlete_achievements a using public.achievement_definitions d
where d.key = a.definition_key and d.kind in ('monthly_award', 'championship');
delete from public.squad_achievements a using public.achievement_definitions d
where d.key = a.definition_key and d.kind in ('monthly_award', 'championship');

-- Season close, championships and the Hall of Fame (supabase/migrations/*_season_archive.sql), on Fall 2026
-- (2026-09-01 to 2026-11-30, final 14 days later). Users 1-6 and 9 compete in Denver, 7 in Boston, 8 hides
-- from rankings; 10-17 are squads A and B (4 each), 18-20 squad C (3).
insert into auth.users (id, email)
select ('00000000-0000-0000-0000-0000000000' || lpad(n::text, 2, '0'))::uuid, 's' || n || '@example.com' from generate_series(1, 20) n;
create function pg_temp.uid(n int) returns uuid language sql immutable as $$
  select ('00000000-0000-0000-0000-0000000000' || lpad(n::text, 2, '0'))::uuid
$$;
create function pg_temp.sq(x text) returns uuid language sql immutable as $$
  select ('eeeeeeee-0000-0000-0000-00000000000' || x)::uuid
$$;
grant execute on function pg_temp.uid(int), pg_temp.sq(text) to authenticated;
update public.profile_private set home_timezone = 'UTC';
update public.profiles set city_id = 5419384;
update public.profiles set city_id = (select id from public.cities where name = 'Boston' and country_code = 'US' order by population desc limit 1)
where id = pg_temp.uid(7);
update public.profile_private set hide_from_rankings = true where user_id = pg_temp.uid(8);

insert into public.squads (id, name, city, city_id) values
  (pg_temp.sq('a'), 'Squad A', 'x', 5419384), (pg_temp.sq('b'), 'Squad B', 'x', 5419384), (pg_temp.sq('c'), 'Squad C', 'x', 5419384);
insert into public.squad_members (squad_id, user_id, role, joined_at)
select pg_temp.sq(case when n <= 13 then 'a' when n <= 17 then 'b' else 'c' end), pg_temp.uid(n), 'member', '2026-08-01'
from generate_series(10, 20) n;

create function pg_temp.points(n int, d date, pts int, squad uuid default null) returns void language sql as $$
  insert into public.points_ledger (user_id, squad_id, season, local_date, source_type, source_id, rule_version, kind, points, reason)
  values (case when n > 0 then pg_temp.uid(n) end, squad, extract(year from d)::int, d, 'challenge', gen_random_uuid(), 'v1', 'award', pts, 'test');
$$;

-- 1 and 2 tie on points (1 got there first); 3 and 4 tie exactly; 9 has the most but a workout waiting for review.
select pg_temp.points(1, '2026-10-10', 500), pg_temp.points(2, '2026-10-20', 500),
       pg_temp.points(3, '2026-10-05', 300), pg_temp.points(4, '2026-10-05', 300),
       pg_temp.points(5, '2026-10-05', 100), pg_temp.points(6, '2026-10-05', 50),
       pg_temp.points(7, '2026-10-05', 999), pg_temp.points(8, '2026-10-05', 5000), pg_temp.points(9, '2026-10-05', 900);
insert into public.workout_sessions (id, user_id, client_session_id, activity, state, started_at, ended_at, active_seconds, home_timezone, local_date)
values ('dddddddd-0000-0000-0000-000000000009', pg_temp.uid(9), gen_random_uuid(), 'run', 'submitted', '2026-10-06 07:00+00', '2026-10-06 07:40+00', 2400, 'UTC', '2026-10-06');
insert into public.workout_scores (session_id, rule_version, status, categories, base, total)
values ('dddddddd-0000-0000-0000-000000000009', 'v1', 'needs_review', '{location}', 0, 0);
select pg_temp.points(0, '2026-10-10', 3000, pg_temp.sq('a')), pg_temp.points(0, '2026-10-10', 2000, pg_temp.sq('b')),
       pg_temp.points(0, '2026-10-10', 9000, pg_temp.sq('c'));
create temp table ledger_before as select sum(points) as total, count(*) as n from public.points_ledger;

-- 1. Only seasons that are over, once ----------------------------------------------------------------------
select throws_ok($$select public.finalize_season(public.season_id_of((now() at time zone 'UTC')::date))$$,
  'P0001', 'period_not_over', 'the running season can''t be closed');
select throws_ok($$select public.finalize_season('2026-10')$$, 'P0001', 'invalid_period', 'only seasons');
select ok(public.finalize_season('2026-fall') > 0, 'Fall 2026 closes and gives its championships');
select isnt((select finalized_at from public.competition_periods where id = '2026-fall'), null, 'the season is marked final');
select is((select count(*)::int from public.competition_periods where id in ('2026-09', '2026-10', '2026-11') and finalized_at is not null), 3,
  'its months are closed first');
select is(public.finalize_season('2026-fall'), 0, 'closing again gives nothing');
select ok(public.finalize_due_periods() > 0, 'the hourly job closes every other month and season that is due');
select is((select count(*)::int from public.competition_periods where finalized_at is null and public.period_final_at(id) <= now()), 0,
  'nothing due is left open');

-- 2. Frozen standings ---------------------------------------------------------------------------------------
select is((select count(*)::int from public.season_standings where period_id = '2026-fall' and board = 'athletes' and scope = 'city' and place = '5419384'), 7,
  'Denver''s athletes are frozen (the hidden one isn''t ranked)');
select is((select array_agg(rank order by rank, points) from public.season_standings
           where period_id = '2026-fall' and board = 'athletes' and scope = 'city' and place = '5419384'),
  array[1, 2, 2, 4, 4, 6, 7], 'board ranks share equal points');
select is((select count(*)::int from public.season_standings where period_id = '2026-fall' and board = 'squads' and scope = 'city'), 2,
  'squads of 4 or more are frozen; a squad of 3 isn''t ranked');

-- 3. Championships --------------------------------------------------------------------------------------
create function pg_temp.won(n int, key text) returns boolean language sql as $$
  select exists (select 1 from public.athlete_achievements where user_id = pg_temp.uid(n) and definition_key = key and period_id = '2026-fall')
$$;
select ok(not exists (select 1 from public.athlete_achievements where user_id = pg_temp.uid(9) and period_id = '2026-fall'),
  'a workout still waiting for review makes an athlete ineligible');
select ok(pg_temp.won(1, 'city_champion'), 'City Champion: the next athlete moves up; tied on points, got there first');
select ok(pg_temp.won(2, 'city_runner_up'), 'City Runner-up: same points, later');
select ok(pg_temp.won(3, 'city_third') and pg_temp.won(4, 'city_third'), 'an exact tie shares third place');
select ok(not pg_temp.won(5, 'city_third'), 'no fourth trophy');
select ok(pg_temp.won(7, 'city_champion'), 'Boston has one ranked athlete: still a City Champion');
select ok(pg_temp.won(7, 'national_champion') and pg_temp.won(1, 'national_runner_up') and pg_temp.won(2, 'national_third'),
  'national titles from the whole country, the ineligible athlete skipped');
select ok(exists (select 1 from public.squad_achievements where squad_id = pg_temp.sq('a') and definition_key = 'squad_city_champion'),
  'City Champions: the top squad');
select ok(exists (select 1 from public.squad_achievements where squad_id = pg_temp.sq('b') and definition_key = 'squad_city_runner_up'),
  'City Runners-up');
select is((select criteria_version from public.achievement_definitions where key = 'city_champion'), 2,
  'the rule change is a new criteria version');
select is((select count(*)::int from public.notification_outbox where kind = 'awards' and user_id = pg_temp.uid(1)), 2, 'the champion is told about each title');
select is((select count(*)::int from public.notification_outbox where kind = 'awards' and user_id = pg_temp.uid(10)), 4,
  'squad members are told about each squad title (two championships, and October''s Squad of the Month twice)');
select ok((select (sum(points), count(*)) from public.points_ledger) = (select (total, n) from ledger_before), 'closing never touches points');

-- 4. The closed season's board can't be rewritten ----------------------------------------------------------
select pg_temp.points(5, '2026-10-06', 1000);
update public.profile_private set hide_from_rankings = true where user_id = pg_temp.uid(3);
delete from auth.users where id = pg_temp.uid(6);
set local role authenticated;
select set_config('request.jwt.claims', json_build_object('sub', pg_temp.uid(1))::text, true);
select is((select points from public.leaderboard('athletes', 'city', '2026-fall') where subject_id = pg_temp.uid(5)), 100::bigint,
  'points added after the close don''t change the closed season');
select ok(not exists (select 1 from public.leaderboard('athletes', 'city', '2026-fall') where subject_id = pg_temp.uid(3)),
  'someone who hides from rankings later is left out');
select is((select rank from public.leaderboard('athletes', 'city', '2026-fall') where subject_id = pg_temp.uid(4)), 4::bigint,
  'and the ranks around them don''t move');
select is((select count(*)::int from public.leaderboard('athletes', 'city', '2026-fall')), 5,
  'a deleted account is gone from it (9, 1, 2, 4, 5)');
select ok((select is_me from public.leaderboard('athletes', 'city', '2026-fall') where subject_id = pg_temp.uid(1)), 'my own row is marked');
select throws_ok($$select * from public.season_standings$$, '42501', null, 'the frozen table is read through the boards only');
select throws_ok($$select public.finalize_season('2026-summer')$$, '42501', null, 'the app can''t close a season');

-- 5. Hall of Fame ------------------------------------------------------------------------------------------
select is((select array_agg(board || ':' || place_rank order by board desc, place_rank) from public.hall_of_fame('city')),
  array['squads:1', 'squads:2', 'athletes:1', 'athletes:2', 'athletes:3', 'athletes:3'], 'my city''s champions, squads first');
reset role;
update public.profile_private set hide_achievements = true where user_id = pg_temp.uid(2);
set local role authenticated;
select ok(not exists (select 1 from public.hall_of_fame('city') where subject_id = pg_temp.uid(2)),
  'an athlete who hides their achievements is left out of the Hall of Fame');

select * from finish();
rollback;
