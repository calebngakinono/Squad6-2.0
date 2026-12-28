begin;
select plan(31);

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

-- Monthly awards (supabase/migrations/*_monthly_awards.sql). October 2026: weeks ending in the month start on
-- Sep 28, Oct 5, 12 and 19. Users 1-11 compete in Denver (7 hides from rankings), 12 in Boston; 13-27 are in
-- squads A, B, C (4 members each) and D (3 members), all in Denver.
insert into auth.users (id, email)
select ('00000000-0000-0000-0000-0000000000' || lpad(n::text, 2, '0'))::uuid, 'm' || n || '@example.com' from generate_series(1, 27) n;
create function pg_temp.uid(n int) returns uuid language sql immutable as $$
  select ('00000000-0000-0000-0000-0000000000' || lpad(n::text, 2, '0'))::uuid
$$;
create function pg_temp.sq(x text) returns uuid language sql immutable as $$
  select ('eeeeeeee-0000-0000-0000-00000000000' || x)::uuid
$$;
grant execute on function pg_temp.uid(int) to authenticated;
update public.profile_private set home_timezone = 'UTC';
update public.profiles set city_id = 5419384;
update public.profiles set city_id = (select id from public.cities where name = 'Boston' and country_code = 'US' order by population desc limit 1)
where id = pg_temp.uid(12);
update public.profile_private set hide_from_rankings = true where user_id = pg_temp.uid(7);

insert into public.squads (id, name, city, city_id) values
  (pg_temp.sq('a'), 'Squad A', 'x', 5419384), (pg_temp.sq('b'), 'Squad B', 'x', 5419384),
  (pg_temp.sq('c'), 'Squad C', 'x', 5419384), (pg_temp.sq('d'), 'Squad D', 'x', 5419384);
insert into public.squad_members (squad_id, user_id, role, joined_at)
select pg_temp.sq(case when n <= 16 then 'a' when n <= 20 then 'b' when n <= 24 then 'c' else 'd' end), pg_temp.uid(n),
       'member', '2026-09-01'
from generate_series(13, 27) n;

-- Points as the ledger holds them (one row per day), and accepted workouts.
create function pg_temp.points(n int, d date, pts int, squad uuid default null) returns void language sql as $$
  insert into public.points_ledger (user_id, squad_id, season, local_date, source_type, source_id, rule_version, kind, points, reason)
  values (case when n > 0 then pg_temp.uid(n) end, squad, extract(year from d)::int, d, 'challenge', gen_random_uuid(), 'v1', 'award', pts, 'test');
$$;
create function pg_temp.workout(n int, d date) returns void language plpgsql as $$
declare id uuid := gen_random_uuid();
begin
  insert into public.workout_sessions (id, user_id, client_session_id, activity, state, started_at, ended_at, active_seconds, home_timezone, local_date)
  values (id, pg_temp.uid(n), gen_random_uuid(), 'run', 'submitted', d + time '07:00', d + time '07:40', 2400, 'UTC', d);
  insert into public.workout_scores (session_id, rule_version, status, categories, base, total)
  values (id, 'v1', 'accepted', '{location}', 170, 170);
end;
$$;
create function pg_temp.won(n int, key text, sc text) returns boolean language sql as $$
  select exists (select 1 from public.athlete_achievements
                 where user_id = pg_temp.uid(n) and definition_key = key and period_id = '2026-10' and scope is not distinct from sc)
$$;
create function pg_temp.squad_won(x text, key text, sc text) returns boolean language sql as $$
  select exists (select 1 from public.squad_achievements
                 where squad_id = pg_temp.sq(x) and definition_key = key and period_id = '2026-10' and scope is not distinct from sc)
$$;

-- Athlete of the Month: 1 and 2 tie on points; 1 reached it earlier. 7 (hidden) has the most.
select pg_temp.points(1, '2026-10-10', 1000), pg_temp.points(2, '2026-10-20', 1000), pg_temp.points(7, '2026-10-05', 5000);
-- Most Improved: 3 and 4 both +300 on the same days (co-winners); 5 +100; 1 and 2 had nothing in September.
select pg_temp.points(n, '2026-09-15', 300), pg_temp.points(n, '2026-10-08', 600) from unnest(array[3, 4]) n;
select pg_temp.points(5, '2026-09-15', 300), pg_temp.points(5, '2026-10-08', 400);
-- Rookie: 8's first accepted workout ever is in October; 9 had one in September.
select pg_temp.workout(8, '2026-10-03'), pg_temp.points(8, '2026-10-03', 900);
select pg_temp.workout(9, '2026-09-20');
-- Most Consistent: 9 trains on 12 days; 10 (below) also on 12 but with fewer points; 11 on fewer days.
select pg_temp.workout(9, ('2026-10-01'::date + k)), pg_temp.points(9, ('2026-10-01'::date + k), 20) from generate_series(0, 11) k;
-- Perfect Month: 10 does 3 workouts in each of the 4 weeks (Sep 28 counts: its week ends Oct 4); 11 misses one.
select pg_temp.workout(10, w + k), pg_temp.points(10, w + k, 10)
from unnest(array['2026-09-28', '2026-10-05', '2026-10-12', '2026-10-19']::date[]) w, generate_series(0, 2) k;
select pg_temp.workout(10, d), pg_temp.points(10, d, 10) from unnest(array['2026-10-26', '2026-10-27', '2026-10-28']::date[]) d;
select pg_temp.workout(11, w + k), pg_temp.points(11, w + k, 10)
from unnest(array['2026-09-28', '2026-10-05', '2026-10-12', '2026-10-19']::date[]) w, generate_series(0, 2) k
where not (w = '2026-10-19' and k = 2);
select pg_temp.points(6, '2026-10-02', 50), pg_temp.points(12, '2026-10-02', 50);

-- Squads: D has the most points but only 3 members. B improved most; A had nothing in September.
select pg_temp.points(0, '2026-10-10', 3000, pg_temp.sq('a')), pg_temp.points(0, '2026-10-10', 2000, pg_temp.sq('b')),
       pg_temp.points(0, '2026-10-10', 1000, pg_temp.sq('c')), pg_temp.points(0, '2026-10-10', 9000, pg_temp.sq('d')),
       pg_temp.points(0, '2026-09-10', 1000, pg_temp.sq('b')), pg_temp.points(0, '2026-09-10', 800, pg_temp.sq('c'));
-- Unbroken: every member of A trains twice in each of the 4 weeks; in C one member misses a week.
select pg_temp.workout(n, w + k)
from generate_series(13, 16) n, unnest(array['2026-09-28', '2026-10-05', '2026-10-12', '2026-10-19']::date[]) w, generate_series(0, 1) k;
select pg_temp.workout(n, w + k)
from generate_series(21, 24) n, unnest(array['2026-09-28', '2026-10-05', '2026-10-12', '2026-10-19']::date[]) w, generate_series(0, 1) k
where not (n = 24 and w = '2026-10-12');

create temp table ledger_before as select sum(points) as total, count(*) as n from public.points_ledger;

-- 1. Only months that are over -------------------------------------------------------------------------
select throws_ok($$select public.finalize_month(public.month_id_of((now() at time zone 'UTC')::date))$$,
  'P0001', 'period_not_over', 'the running month can''t be closed');
select throws_ok($$select public.finalize_month('2026-winter')$$, 'P0001', 'invalid_period', 'only months');

select ok(public.finalize_month('2026-10') > 0, 'October closes and gives its awards');
select isnt((select finalized_at from public.competition_periods where id = '2026-10'), null, 'October is marked final');

-- 2. Athlete awards ------------------------------------------------------------------------------------
select ok(pg_temp.won(1, 'athlete_of_the_month', 'city'), 'Athlete of the Month in Denver: tied on points, reached it first');
select ok(not pg_temp.won(2, 'athlete_of_the_month', 'city'), 'the athlete who reached the same total later doesn''t share it');
select ok(not exists (select 1 from public.athlete_achievements where user_id = pg_temp.uid(7)),
  'someone hidden from rankings wins nothing, even with the most points');
select ok(pg_temp.won(1, 'athlete_of_the_month', 'country'), 'and nationally (11 competitors in the US)');
select is((select stats ->> 'competitors' from public.athlete_achievements
           where user_id = pg_temp.uid(1) and definition_key = 'athlete_of_the_month' and scope = 'city'), '10',
  'the hidden athlete isn''t counted as a competitor either');
select is((select stats ->> 'place' from public.athlete_achievements
           where user_id = pg_temp.uid(1) and definition_key = 'athlete_of_the_month' and scope = 'city'), 'Denver', 'the place is recorded');
select ok(pg_temp.won(12, 'athlete_of_the_month', 'city'), 'Boston has one competitor: titles are given anyway');
select ok(pg_temp.won(3, 'most_improved', 'city') and pg_temp.won(4, 'most_improved', 'city'), 'an exact tie gives co-winners');
select is((select stats ->> 'co_winners' from public.athlete_achievements
           where user_id = pg_temp.uid(3) and definition_key = 'most_improved' and scope = 'city'), '2', 'the award says it was shared');
select ok(not pg_temp.won(1, 'most_improved', 'city'), 'no Most Improved from nothing the month before');
select ok(pg_temp.won(8, 'rookie_of_the_month', 'city'), 'Rookie of the Month: first workout that counted this month');
select ok(not pg_temp.won(9, 'rookie_of_the_month', 'city'), 'not for someone who trained the month before');
select ok(pg_temp.won(9, 'most_consistent', 'city'), 'Most Consistent: 12 days with a workout');
select is((select stats ->> 'active_days' from public.athlete_achievements
           where user_id = pg_temp.uid(9) and definition_key = 'most_consistent' and scope = 'city'), '12', 'with the days behind it');
select ok(pg_temp.won(10, 'perfect_month', null), 'Perfect Month: 3 workouts in every week ending in the month');
select ok(not pg_temp.won(11, 'perfect_month', null), 'one week with 2 is not a perfect month');

-- 3. Squad awards ----------------------------------------------------------------------------------------
select ok(pg_temp.squad_won('a', 'squad_of_the_month', 'city'), 'Squad of the Month: most points among squads of 4 or more');
select ok(not exists (select 1 from public.squad_achievements where squad_id = pg_temp.sq('d')), 'a squad of 3 isn''t ranked');
select ok(pg_temp.squad_won('a', 'squad_of_the_month', 'country'), 'and nationally, however few squads compete');
select ok(pg_temp.squad_won('b', 'most_improved_squad', 'city'), 'Most Improved Squad');
select ok(pg_temp.squad_won('a', 'unbroken_squad', null), 'Unbroken Squad: every member, every week');
select ok(not pg_temp.squad_won('c', 'unbroken_squad', null), 'not when one member missed a week');

-- 4. Once only, announced, read-only ---------------------------------------------------------------------
select is(public.finalize_month('2026-10'), 0, 'closing again gives nothing');
select is((select count(*)::int from public.notification_outbox where kind = 'awards' and user_id = pg_temp.uid(1)), 2,
  'the winner is told about each award');
select is((select count(*)::int from public.notification_outbox where kind = 'awards' and user_id in (pg_temp.uid(13), pg_temp.uid(16))), 6,
  'every squad member is told about the squad''s awards');
select ok((select (sum(points), count(*)) from public.points_ledger) = (select (total, n) from ledger_before), 'awards never touch points');

set local role authenticated;
select set_config('request.jwt.claims', json_build_object('sub', pg_temp.uid(1))::text, true);
select throws_ok($$select public.finalize_month('2026-09')$$, '42501', null, 'the app can''t close a month');

select * from finish();
rollback;
