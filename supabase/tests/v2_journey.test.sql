begin;
select plan(24);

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

-- The v2 journey end to end (workstream 18), through the real functions wherever the app calls them:
-- onboarding (flow v7) → a squad formed by invite → gym workouts scored by the engine → monthly boards → the
-- month and the season closed → awards, championships, Hall of Fame and recaps that agree with each other.
-- Plus the two promises that must hold across features: Nutrition and training places never change points.
--
-- Fall 2026 (Sep–Nov) is over and past its review window, so it can be closed. Workouts are built directly
-- (start_workout uses the real clock) the way scoring.test.sql does, then scored by score_day.
-- Athletes 1–4 form "Journey Squad" in Denver; 5 trains solo in Denver.

insert into auth.users (id, email)
select ('00000000-0000-0000-0000-0000000018' || lpad(n::text, 2, '0'))::uuid, 'j' || n || '@example.com' from generate_series(1, 5) n;
create function pg_temp.uid(n int) returns uuid language sql immutable as $$
  select ('00000000-0000-0000-0000-0000000018' || lpad(n::text, 2, '0'))::uuid
$$;
create function pg_temp.act_as(n int) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', pg_temp.uid(n))::text, true);
$$;
grant execute on function pg_temp.uid(int), pg_temp.act_as(int) to authenticated;
create temp table ctx (k text primary key, v text);
grant all on ctx to authenticated;

-- 1. Onboarding (flow v7) ----------------------------------------------------------------------------------
set local role authenticated;
select pg_temp.act_as(n), public.complete_onboarding(7,
  jsonb_build_object('training_environment', case when n = 5 then 'outdoors' else 'gym' end, 'watch', 'apple_watch'),
  'Athlete ' || n, 5419384, 'UTC', 4)
from generate_series(1, 5) n;
reset role;
select is((select count(*)::int from public.profile_private where user_id = any (array(select pg_temp.uid(n) from generate_series(1, 5) n))
           and onboarding_completed_at is not null and onboarding_flow_version = 7), 5, 'five athletes finish onboarding v7');
select is((select training_environment from public.profile_private where user_id = pg_temp.uid(5)), 'outdoors',
  'the onboarding answer becomes the training environment');

-- 2. A squad formed by invite ------------------------------------------------------------------------------
set local role authenticated;
select pg_temp.act_as(1);
insert into ctx values ('squad', public.create_squad('Journey Squad', 5419384));
reset role;
insert into ctx values ('code', (select code from public.squad_invite_codes where squad_id = (select v from ctx where k = 'squad')::uuid));
set local role authenticated;
select pg_temp.act_as(n), public.request_to_join((select v from ctx where k = 'code')) from generate_series(2, 4) n;
select pg_temp.act_as(1);
select public.decide_join_request(r.id, true)
from public.squad_join_requests r where r.squad_id = (select v from ctx where k = 'squad')::uuid;
reset role;
select is((select count(*)::int from public.squad_members where squad_id = (select v from ctx where k = 'squad')::uuid and left_at is null), 4,
  'the captain approves three requests: a squad of four');
-- They formed it in August (the real join just happened, today): back-date it so October counts for the squad.
update public.squad_members set joined_at = '2026-08-01' where squad_id = (select v from ctx where k = 'squad')::uuid;

-- 3. Workouts, scored by the engine ------------------------------------------------------------------------
select public.set_scoring_active('v1', '2026-01-01');
create function pg_temp.gym(n int, d date, minutes int default 45, sets int default 12) returns uuid language plpgsql as $$
declare
  id uuid := gen_random_uuid();
  t0 timestamptz := d + time '07:00';
begin
  insert into public.workout_sessions (id, user_id, client_session_id, activity, state, started_at, ended_at, active_seconds, home_timezone, local_date, squad_id)
  values (id, pg_temp.uid(n), gen_random_uuid(), 'strength', 'submitted', t0, t0 + make_interval(mins => minutes), minutes * 60, 'UTC', d,
          (select m.squad_id from public.squad_members m where m.user_id = pg_temp.uid(n) and m.left_at is null));
  insert into public.strength_sets (session_id, client_set_id, exercise, reps, effective_at)
  select id, gen_random_uuid(), 'Squat', 8, t0 + make_interval(secs => 60 + i * ((minutes * 60 - 120) / (sets - 1)))
  from generate_series(0, sets - 1) i;
  perform public.score_day(pg_temp.uid(n), d);
  return id;
end;
$$;
-- October: 1 trains three days, 2 twice, 3 once, 4 not at all, 5 (solo) twice. November: 2 once more.
insert into ctx select 'w1_' || i, pg_temp.gym(1, d)::text from unnest(array['2026-10-05', '2026-10-12', '2026-10-19']::date[]) with ordinality as t(d, i);
insert into ctx select 'w2_' || i, pg_temp.gym(2, d)::text from unnest(array['2026-10-06', '2026-10-13', '2026-11-03']::date[]) with ordinality as t(d, i);
insert into ctx values ('w3_1', pg_temp.gym(3, '2026-10-07')::text);
insert into ctx select 'w5_' || i, pg_temp.gym(5, d)::text from unnest(array['2026-10-08', '2026-10-15']::date[]) with ordinality as t(d, i);
-- A timer with nothing logged: recorded, no points.
insert into ctx values ('timer', pg_temp.gym(4, '2026-10-09', 45, 2)::text);

select is((select count(*)::int from public.workout_scores s join ctx on ctx.v::uuid = s.session_id where ctx.k like 'w%' and s.status = 'accepted'), 9,
  'every gym workout with a live set log is accepted');
select ok((select total from public.workout_scores where session_id = (select v from ctx where k = 'w1_1')::uuid) >= 170,
  'and earns at least the 170 for showing up');
select is((select coalesce(sum(points), 0)::int from public.points_ledger where user_id = pg_temp.uid(4)), 0,
  'two sets in 45 minutes earns nothing');
select is((select count(distinct squad_id)::int from public.points_ledger where user_id = any (array[pg_temp.uid(1), pg_temp.uid(2), pg_temp.uid(3)])),
  1, 'members'' points go to their squad');
select ok((select bool_and(squad_id is null) from public.points_ledger where user_id = pg_temp.uid(5)), 'a solo athlete''s points go to no squad');

create temp table before as select user_id, sum(points) as points from public.points_ledger group by user_id;
grant select on before to authenticated;

-- 4. Nutrition and training places never change points ----------------------------------------------------
insert into public.entitlements (user_id, entitlement, active, expires_at, last_event_at)
values (pg_temp.uid(2), 'nutrition', true, now() + interval '30 days', now());
update public.nutrition_settings set subscriptions_live = true;
set local role authenticated;
select pg_temp.act_as(3);
with p as (insert into public.training_places (name, kind, location_check) values ('Garage', 'home', true) returning id)
insert into ctx select 'place', id::text from p;
select public.set_workout_place((select v from ctx where k = 'w3_1')::uuid, (select v from ctx where k = 'place')::uuid, true);
reset role;
select public.score_day(pg_temp.uid(2), '2026-10-06'), public.score_day(pg_temp.uid(3), '2026-10-07');
select ok(public.has_nutrition(pg_temp.uid(2)), 'athlete 2 has Squad Six Nutrition');
select is((select array_agg(user_id::text || ':' || points order by user_id) from (select user_id, sum(points) as points from public.points_ledger group by user_id) x),
          (select array_agg(user_id::text || ':' || points order by user_id) from before),
  'having Nutrition or tagging a place changes no one''s points, even after rescoring');
select is((select location_checked from public.workout_places where session_id = (select v from ctx where k = 'w3_1')::uuid), false,
  'a gym check claimed weeks later is stored as unchecked');

-- 5. Boards while the month is provisional -----------------------------------------------------------------
set local role authenticated;
select pg_temp.act_as(5);
select is((select subject_id from public.leaderboard('athletes', 'city', '2026-10') where rank = 1), pg_temp.uid(1),
  'October in Denver: athlete 1 leads (three workouts)');
select is((select rank from public.leaderboard('athletes', 'city', '2026-10') where is_me), 2::bigint,
  'the solo athlete is ranked too');
select ok((select is_ranked from public.leaderboard('squads', 'city', '2026-10') where subject_id = (select v from ctx where k = 'squad')::uuid),
  'a squad of four is ranked');
reset role;

-- 6. Closing October and Fall ------------------------------------------------------------------------------
select ok(public.finalize_month('2026-10', false) > 0, 'October closes and gives its awards');
select ok(exists (select 1 from public.athlete_achievements where user_id = pg_temp.uid(1) and definition_key = 'athlete_of_the_month' and period_id = '2026-10' and scope = 'city'),
  'athlete 1 is Athlete of the Month in Denver');
select ok(public.finalize_season('2026-fall', false) > 0, 'Fall closes and gives its championships');
select ok(exists (select 1 from public.squad_achievements where squad_id = (select v from ctx where k = 'squad')::uuid and period_id = '2026-fall'),
  'Journey Squad is a Fall champion in its city');

set local role authenticated;
select pg_temp.act_as(1);
select ok(exists (select 1 from public.hall_of_fame('city') where subject_id = pg_temp.uid(1) and period_id = '2026-fall' and place_rank = 1),
  'the Hall of Fame shows athlete 1 as Denver''s Fall champion');
create temp table r as select * from public.season_recap('2026-fall');
select is((select (status, city_rank) from r), ('final'::text, 1::bigint), 'their recap is final and agrees: first in Denver');
select is((select points from r), (select points from before where user_id = pg_temp.uid(1))::bigint, 'with the points the ledger holds');
select ok((select 'Athlete of the Month · October 2026' = any (titles) from r), 'and lists the title won in October');
create temp table q as select * from public.squad_season_recap('2026-fall');
reset role;
-- Counted as the owner: an athlete can read only their own ledger rows.
select is((select points from q),
  (select sum(points) from public.points_ledger where squad_id = (select v from ctx where k = 'squad')::uuid and local_date between '2026-09-01' and '2026-11-30'),
  'the squad recap adds up to what its members earned there');
select is((select count(*) from unnest((select titles from q)) t), (select count(distinct t) from unnest((select titles from q)) t),
  'a title won in the city and in the country reads as two different lines');

select * from finish();
rollback;
