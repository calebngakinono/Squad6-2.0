begin;
select plan(39);

-- Start from periods nobody has closed. The hourly job (squadsix-finalize-periods) closes past months and seasons
-- on its own, so on a database that has been up past :17 they are already closed and the results would depend on
-- the clock. Undone with the rest of the test (rollback).
update public.competition_periods set finalized_at = null;
delete from public.season_standings;
delete from public.athlete_achievements a using public.achievement_definitions d
where d.key = a.definition_key and d.kind in ('monthly_award', 'championship');
delete from public.squad_achievements a using public.achievement_definitions d
where d.key = a.definition_key and d.kind in ('monthly_award', 'championship');

-- Season recaps (supabase/migrations/*_season_recaps.sql) on Fall 2026. Users 1-4 are squad A in Denver;
-- 5 has no squad.
insert into auth.users (id, email)
select ('00000000-0000-0000-0000-0000000000' || lpad(n::text, 2, '0'))::uuid, 'r' || n || '@example.com' from generate_series(1, 5) n;
create function pg_temp.uid(n int) returns uuid language sql immutable as $$
  select ('00000000-0000-0000-0000-0000000000' || lpad(n::text, 2, '0'))::uuid
$$;
grant execute on function pg_temp.uid(int) to authenticated;
update public.profile_private set home_timezone = 'UTC';
update public.profiles set city_id = 5419384;
insert into public.squads (id, name, city, city_id) values ('eeeeeeee-0000-0000-0000-00000000000a', 'Recap Squad', 'x', 5419384);
insert into public.squad_members (squad_id, user_id, role, joined_at)
select 'eeeeeeee-0000-0000-0000-00000000000a', pg_temp.uid(n), case when n = 1 then 'captain' else 'member' end, '2026-08-01'
from generate_series(1, 4) n;

create function pg_temp.workout(n int, d date, status text default 'accepted', name text default null) returns void language plpgsql as $$
declare id uuid := gen_random_uuid();
begin
  insert into public.workout_sessions (id, user_id, client_session_id, activity, activity_name, state, started_at, ended_at, active_seconds, home_timezone, local_date, squad_id)
  values (id, pg_temp.uid(n), gen_random_uuid(), 'strength', name, 'submitted', d + time '07:00', d + time '07:45', 2700, 'UTC', d,
          case when n <= 4 then 'eeeeeeee-0000-0000-0000-00000000000a'::uuid end);
  insert into public.workout_scores (session_id, rule_version, status, categories, base, total)
  values (id, 'v1', status, '{location}', case when status = 'accepted' then 170 else 0 end, case when status = 'accepted' then 170 else 0 end);
  if status = 'accepted' then
    insert into public.points_ledger (user_id, squad_id, season, local_date, source_type, source_id, rule_version, kind, points, reason)
    values (pg_temp.uid(n), case when n <= 4 then 'eeeeeeee-0000-0000-0000-00000000000a'::uuid end, 2026, d, 'workout', id, 'v1', 'award', 170, 'test');
  end if;
end;
$$;

-- 1: three Calisthenics workouts in one week of October, one more in November (another week), one recorded
-- (no points) and one in Summer (another season). 2: one workout. 5: one workout, no squad.
select pg_temp.workout(1, d, 'accepted', 'Calisthenics') from unnest(array['2026-10-05', '2026-10-06', '2026-10-06']::date[]) d;
select pg_temp.workout(1, '2026-11-10'), pg_temp.workout(1, '2026-11-11', 'recorded'), pg_temp.workout(1, '2026-08-20');
select pg_temp.workout(2, '2026-10-07'), pg_temp.workout(5, '2026-10-07');
-- The day after Fall, in the same week as its last day.
select pg_temp.workout(5, '2026-12-01');
insert into public.athlete_achievements (user_id, definition_key, criteria_version, award_key, earned_at, period_id, scope, city_id, country_code)
values (pg_temp.uid(1), 'athlete_of_the_month', 1, 'test-aotm', '2026-11-09 12:00+00', '2026-10', 'city', 5419384, 'US'),
       (pg_temp.uid(1), 'athlete_of_the_month', 1, 'test-aotm-summer', '2026-09-09 12:00+00', '2026-08', 'city', 5419384, 'US');

set local role authenticated;
select set_config('request.jwt.claims', json_build_object('sub', pg_temp.uid(1))::text, true);
create temp table r as select * from public.season_recap('2026-fall');

select is((select points from r), 680::bigint, 'points this season only (not Summer, not the recorded workout)');
select is((select workouts from r), 4, 'workouts that counted');
select is((select active_days from r), 3, 'days with one');
select is((select active_minutes from r), 180, 'minutes');
select is((select (weeks_active, best_week) from r), (2, 3), 'weeks with a workout, and the best week');
-- Fall 2026 touches 14 weeks, from Monday, August 31 to the one of November 30.
select is((select by_week from r), '{0,0,0,0,0,3,0,0,0,0,1,0,0,0}'::int[], 'the workouts of each week, with the empty ones');
select is((select (top_activity, top_activity_name) from r), ('strength'::text, 'Calisthenics'::text), 'what I trained most, by name');
select is((select (city, city_rank) from r), ('Denver'::text, 1::bigint), 'my place in my city, as the board has it');
select is((select country_rank from r), 1::bigint, 'and nationally');
select is((select titles from r), array['Athlete of the Month · October 2026'], 'titles won in the season only');
select ok((select status from r) in ('provisional', 'final'), 'a past season is provisional or final');
select is((select status from public.season_recap()), 'running', 'this season is still running');
-- Everybody here lives in UTC, and a season begins in December, March, June or September.
select is((select cardinality(by_week) from public.season_recap()),
  (select (d::date - date_trunc('week', date_trunc('month', d) - make_interval(months => extract(month from d)::int % 3))::date) / 7 + 1
   from (select now() at time zone 'UTC' as d) t),
  'and has its weeks up to this one');
select is((select by_week from public.season_recap('2099-fall')), '{}'::int[], 'one that hasn''t begun has none');
select throws_ok($$select * from public.season_recap('2026-10')$$, 'P0001', 'invalid_period', 'seasons only');

create temp table q as select * from public.squad_season_recap('2026-fall');
select is((select (squad_name, members, points, workouts, active_members) from q), ('Recap Squad'::text, 4, 850::bigint, 5, 2),
  'my squad: totals only');
select is((select active_minutes from q), 225, 'squad minutes');
select is((select by_week from q), '{0,0,0,0,0,4,0,0,0,0,1,0,0,0}'::int[], 'the squad''s weeks are its totals');

select set_config('request.jwt.claims', json_build_object('sub', pg_temp.uid(5))::text, true);
select throws_ok($$select * from public.squad_season_recap('2026-fall')$$, 'P0001', 'no_squad', 'no squad, no squad recap');
select is((select workouts from public.season_recap('2026-fall')), 1, 'everyone gets their own recap');
select is((select by_week[14] from public.season_recap('2026-fall')), 0, 'a week two seasons share: the first has only its own days');
select is((select by_week[1] from public.season_recap('2027-winter')), 1, 'and the second the others');

-- Sharing one on Social (*_share_season.sql) ------------------------------------------------------------------------------------
reset role;
update public.competition_periods set ranked = (id = '2026-fall'), titles = false where kind = 'season';
insert into public.squad_achievements (squad_id, definition_key, criteria_version, award_key, earned_at, period_id, scope, city_id, country_code)
values ('eeeeeeee-0000-0000-0000-00000000000a', 'squad_of_the_month', 1, 'test-sotm', '2026-11-09 12:00+00', '2026-10', 'city', 5419384, 'US');
create temp table award as
  select a.award_key as k, a.id from public.athlete_achievements a where a.award_key like 'test-%'
  union all select a.award_key, a.id from public.squad_achievements a where a.award_key like 'test-%';
create temp table posted (k text primary key, id uuid);
grant all on award, posted to authenticated;
create function pg_temp.award(key text) returns uuid[] language sql as $$ select array(select id from award where k = key) $$;
create function pg_temp.card(key text) returns jsonb language sql as $$
  select l.card from posted p, public.social_list('post', p.id) l where p.k = key
$$;
grant execute on all functions in schema pg_temp to authenticated;
set local role authenticated;

select set_config('request.jwt.claims', json_build_object('sub', pg_temp.uid(1))::text, true);
select throws_ok($$select public.share_season_to_social('2026-fall', '{workouts,points,minutes,days}')$$, 'P0001', 'invalid_choice', 'three numbers at most');
select throws_ok($$select public.share_season_to_social('2026-fall', '{route}')$$, 'P0001', 'invalid_choice', 'nothing else can be asked for');
select throws_ok($$select public.share_season_to_social('2026-summer', '{city}')$$, 'P0001', 'invalid_choice', 'a season of practice has no places');
select throws_ok($$select public.share_season_to_social('2026-spring')$$, 'P0001', 'nothing_to_share', 'a season without a workout isn''t shared');
select throws_ok($$select public.share_season_to_social('2026-fall', '{}', pg_temp.award('test-aotm-summer'))$$, 'P0001', 'achievement_not_found',
  'an award of another season doesn''t belong on it');
select throws_ok($$select public.share_season_to_social('2026-fall', '{}', pg_temp.award('test-sotm'))$$, 'P0001', 'achievement_not_found',
  'nor does one of the squad''s on mine');

insert into posted select 'bare', public.share_season_to_social('2026-summer');
select is(pg_temp.card('bare'), '{"season": "2026-summer", "heights": [0,0,0,0,0,0,0,0,0,0,0,33,0,0]}'::jsonb,
  'without a choice only what the season looked like, not how many workouts that were');
insert into posted select 'mine', public.share_season_to_social('2026-fall', '{workouts,minutes,best,city,activity}', pg_temp.award('test-aotm'), false, ' My fall. ');
select is(pg_temp.card('mine') - 'titles' - 'city', '{"season": "2026-fall", "heights": [0,0,0,0,0,100,0,0,0,0,33,0,0,0], "workouts": 4, "minutes": 180, "best": 3,
  "activity": {"key": "strength", "name": "Calisthenics"}}'::jsonb, 'what was chosen, from the server''s own numbers');
select is(pg_temp.card('mine') -> 'city', (select jsonb_build_object('name', city, 'rank', city_rank, 'of', city_ranked) from r), 'my place as the recap has it');
select is(pg_temp.card('mine') -> 'titles', jsonb_build_array(jsonb_build_object('id', (pg_temp.award('test-aotm'))[1], 'name', 'Athlete of the Month', 'artwork', 'award:athlete-of-the-month')),
  'and what was won in it');
select throws_ok($$select public.share_season_to_social('2026-fall')$$, 'P0001', 'already_shared', 'a season is posted once');
insert into posted select 'ours', public.share_season_to_social('2026-fall', '{points,athletes}', pg_temp.award('test-sotm'), true, null, 'squad');
select is(pg_temp.card('ours') - 'titles', '{"season": "2026-fall", "heights": [0,0,0,0,0,100,0,0,0,0,25,0,0,0], "points": 850, "athletes": 2,
  "squad": {"id": "eeeeeeee-0000-0000-0000-00000000000a", "name": "Recap Squad"}}'::jsonb, 'the squad''s is another post, with totals only');

select set_config('request.jwt.claims', json_build_object('sub', pg_temp.uid(2))::text, true);
select lives_ok($$select public.share_season_to_social('2026-fall', '{points}', '{}', true)$$, 'and everybody in the squad can post it');
select throws_ok($$select public.share_season_to_social('2026-fall', '{}', pg_temp.award('test-aotm'))$$, 'P0001', 'achievement_not_found', 'but nobody somebody else''s award');
select set_config('request.jwt.claims', json_build_object('sub', pg_temp.uid(5))::text, true);
select throws_ok($$select public.share_season_to_social('2026-fall', '{}', '{}', true)$$, 'P0001', 'no_squad', 'no squad, nothing of a squad to share');

reset role;
update public.athlete_achievements set revoked_at = now(), revoked_reason = 'test' where id = any (pg_temp.award('test-aotm'));
select is((select p.card ->> 'workouts' || (p.card ->> 'titles') from public.social_posts p join posted on posted.id = p.id where k = 'mine'), '4[]',
  'an award that is taken back leaves the season it was shown in');
select is((select jsonb_array_length(p.card -> 'titles') from public.social_posts p join posted on posted.id = p.id where k = 'ours'), 1, 'and no other');

select * from finish();
rollback;
