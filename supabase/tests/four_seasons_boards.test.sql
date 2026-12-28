begin;
select plan(34);

-- Start from periods nobody has closed. The hourly job (squadsix-finalize-periods) closes past months and seasons
-- on its own, so on a database that has been up past :17 they are already closed and the results would depend on
-- the clock. Undone with the rest of the test (rollback).
update public.competition_periods set finalized_at = null;
delete from public.season_standings;
delete from public.athlete_achievements a using public.achievement_definitions d
where d.key = a.definition_key and d.kind in ('monthly_award', 'championship');
delete from public.squad_achievements a using public.achievement_definitions d
where d.key = a.definition_key and d.kind in ('monthly_award', 'championship');

-- Cities: Denver 5419384, Boulder 5574991 (US), Toronto 6167865 (CA).
insert into auth.users (id, email)
select ('00000000-0000-0000-0000-0000000000' || lpad(n::text, 2, '0'))::uuid, 'b' || n || '@example.com' from generate_series(1, 9) n;
create function pg_temp.uid(n int) returns uuid language sql as $$ select ('00000000-0000-0000-0000-0000000000' || lpad(n::text, 2, '0'))::uuid $$;
update public.profile_private set home_timezone = 'UTC';
update public.profiles set display_name = 'A' || right(id::text, 2),
  city_id = case when right(id::text, 2)::int <= 5 or right(id::text, 2)::int = 9 then 5419384
                 when right(id::text, 2)::int = 6 then 5574991 else 6167865 end;

insert into public.squads (id, name, city, city_id) values
  ('bbbbbbbb-0000-0000-0000-000000000001', 'Denver Four', 'x', 5419384),
  ('bbbbbbbb-0000-0000-0000-000000000002', 'Denver Solo', 'x', 5419384);
insert into public.squad_members (squad_id, user_id, role, joined_at)
select 'bbbbbbbb-0000-0000-0000-000000000001', pg_temp.uid(n), case when n = 1 then 'captain' else 'member' end, '2026-01-01'
from generate_series(1, 4) n;
insert into public.squad_members (squad_id, user_id, role, joined_at) values ('bbbbbbbb-0000-0000-0000-000000000002', pg_temp.uid(5), 'captain', '2026-01-01');

create function pg_temp.award(n int, pts int, d date, squad text default null) returns void language sql as $$
  insert into public.points_ledger (user_id, squad_id, season, local_date, source_type, source_id, rule_version, kind, points, reason)
  values (pg_temp.uid(n), squad::uuid, extract(year from d)::int, d, 'workout', gen_random_uuid(), 'v1', 'award', pts, 'test');
$$;
-- November 2026 (Fall): 1 > 2 = 3 (3 reached it first) > 4; Boulder and Toronto athletes too.
select pg_temp.award(1, 500, '2026-11-10', 'bbbbbbbb-0000-0000-0000-000000000001');
select pg_temp.award(3, 300, '2026-11-05', 'bbbbbbbb-0000-0000-0000-000000000001');
select pg_temp.award(2, 300, '2026-11-20', 'bbbbbbbb-0000-0000-0000-000000000001');
select pg_temp.award(4, 100, '2026-11-12', 'bbbbbbbb-0000-0000-0000-000000000001');
select pg_temp.award(5, 900, '2026-11-12', 'bbbbbbbb-0000-0000-0000-000000000002');
select pg_temp.award(6, 700, '2026-11-12');
select pg_temp.award(7, 800, '2026-11-12');
-- December 2026 and January 2027 (both Winter 2027): the month resets, the season doesn't.
select pg_temp.award(4, 1000, '2026-12-03', 'bbbbbbbb-0000-0000-0000-000000000001');
select pg_temp.award(1, 200, '2027-01-04', 'bbbbbbbb-0000-0000-0000-000000000001');
-- A hidden athlete in Denver with the most points of all.
select pg_temp.award(9, 5000, '2026-11-15');
update public.profile_private set hide_from_rankings = true where user_id = pg_temp.uid(9);

create function pg_temp.board(who int, board text, scope text, period text, pg int default 0, size int default 50) returns text
language plpgsql as $$
declare out text;
begin
  perform set_config('request.jwt.claims', json_build_object('sub', pg_temp.uid(who))::text, true);
  select string_agg(coalesce(rank::text, '-') || ' ' || name || ' ' || points, ', ' order by null)
    into out from public.leaderboard(board, scope, period, pg, size);
  return out;
end;
$$;
grant execute on function pg_temp.uid(int), pg_temp.board(int, text, text, text, int, int) to authenticated;
set local role authenticated;

-- Athletes, a past month, my city. Ties share a rank; whoever reached the total first is listed first.
select is(pg_temp.board(1, 'athletes', 'city', '2026-11'), '1 A05 900, 2 A01 500, 3 A03 300, 3 A02 300, 5 A04 100',
  'city board for November: shared rank on a tie, earlier total first; hidden athlete left out');
select is(pg_temp.board(1, 'athletes', 'country', '2026-11'), '1 A05 900, 2 A06 700, 3 A01 500, 4 A03 300, 4 A02 300, 6 A04 100',
  'national board: my country only (Toronto is not in it)');
select is(pg_temp.board(7, 'athletes', 'country', '2026-11'), '1 A07 800', 'a Canadian athlete competes in Canada');
select is(pg_temp.board(1, 'athletes', 'city', '2026-12'), '1 A04 1000, - A01 0', 'December starts from zero (monthly reset); I still see my own row');
select is(pg_temp.board(1, 'athletes', 'city', '2027-winter'), '1 A04 1000, 2 A01 200', 'Winter 2027 adds December and January');
select is(pg_temp.board(1, 'athletes', 'city', 'all_time'), '1 A04 1100, 2 A05 900, 3 A01 700, 4 A03 300, 4 A02 300',
  'all time keeps everything (season resets never touch lifetime)');
select is(pg_temp.board(1, 'athletes', 'city', '2026-fall'), pg_temp.board(1, 'athletes', 'city', '2026-11'),
  'Fall 2026 (Sep–Nov) equals November here');

-- My squad: only current members, ranked among themselves.
select is(pg_temp.board(2, 'athletes', 'squad', '2026-11'), '1 A01 500, 2 A03 300, 2 A02 300, 4 A04 100', 'my squad board');
select throws_ok($$select pg_temp.board(6, 'athletes', 'squad', '2026-11')$$, 'P0001', 'no_squad', 'no squad, no squad board');

-- Squads board: ranked from 4 members.
select is(pg_temp.board(1, 'squads', 'city', '2026-11'), '1 Denver Four 1200, - Denver Solo 900',
  'squads: plain total, a one-person squad listed but not ranked');
select throws_ok($$select pg_temp.board(1, 'squads', 'squad', '2026-11')$$, 'P0001', 'invalid_scope', 'there is no squads-in-my-squad board');
select throws_ok($$select pg_temp.board(1, 'athletes', 'world', '2026-11')$$, 'P0001', 'invalid_scope', 'no world board');
select throws_ok($$select pg_temp.board(1, 'athletes', 'city', '2026-13')$$, 'P0001', 'invalid_period', 'bad periods are refused');
select throws_ok($$select pg_temp.board(1, 'teams', 'city', '2026-11')$$, 'P0001', 'invalid_board', 'bad boards are refused');

-- My row: points to pass the next athlete, and the total for paging.
select set_config('request.jwt.claims', json_build_object('sub', pg_temp.uid(3))::text, true);
select is((select points_to_next from public.leaderboard('athletes', 'city', '2026-11') where is_me), 201::bigint,
  'I need 201 points to pass the athlete above me');
select is((select total_ranked from public.leaderboard('athletes', 'city', '2026-11') limit 1), 5, 'five athletes hold a rank');
select is((select count(*)::int from public.leaderboard('athletes', 'city', '2026-11') where points_to_next is not null), 1,
  'only my row carries points to next');

-- Paging: page 2 of size 2, plus my row and its neighbours.
select is(pg_temp.board(4, 'athletes', 'city', '2026-11', 1, 2), '3 A03 300, 3 A02 300, 5 A04 100', 'page 2 (rows 3–4) plus my own row');
select is(pg_temp.board(1, 'athletes', 'city', '2026-11', 3, 1), '1 A05 900, 2 A01 500, 3 A03 300, 3 A02 300',
  'a far page still includes me and the rows around me');

-- Hidden: left out for everyone else, shown to me without a rank.
select is(pg_temp.board(9, 'athletes', 'city', '2026-11'), '1 A05 900, 2 A01 500, 3 A03 300, 3 A02 300, 5 A04 100, - A09 5000',
  'a hidden athlete sees their own row, unranked, and shifts nobody');

-- Movement: rank at the end of yesterday (all time is always running).
reset role;
select pg_temp.award(3, 20000, (now() at time zone 'UTC')::date, 'bbbbbbbb-0000-0000-0000-000000000001');
select pg_temp.award(2, 10000, (now() at time zone 'UTC')::date - 1, 'bbbbbbbb-0000-0000-0000-000000000001');
set local role authenticated;
select set_config('request.jwt.claims', json_build_object('sub', pg_temp.uid(4))::text, true);
select results_eq($$select name, rank, previous_rank from public.leaderboard('athletes', 'squad', 'all_time') order by name$$,
  $$values ('A01'::text, 4::bigint, 3::bigint), ('A02', 2, 1), ('A03', 1, 4), ('A04', 3, 2)$$,
  'today''s points move A03 from fourth to first; everyone else moves down one');
select is((select previous_rank from public.leaderboard('athletes', 'city', '2026-11') where is_me), null::bigint,
  'no movement on a finished month');

-- Progress for a period, with lifetime points.
select set_config('request.jwt.claims', json_build_object('sub', pg_temp.uid(1))::text, true);
select results_eq($$select period_id, period_name, period_points, lifetime_points from public.my_progress_in('2027-winter')$$,
  $$values ('2027-winter'::text, 'Winter 2027'::text, 200::bigint, 700::bigint)$$, 'season points and lifetime points');
select is((select period_points from public.my_progress_in('all_time')), 700::bigint, 'all time = lifetime');
select is((select period_id from public.my_progress_in('this_season')), public.season_id_of((now() at time zone 'UTC')::date),
  'this season follows today');

-- Profiles and squad pages show the current season (by its id, not the calendar year).
reset role;
select pg_temp.award(6, 77, (now() at time zone 'UTC')::date);
set local role authenticated;
select is((select season_points from public.social_profile(pg_temp.uid(6))), 77::bigint, 'profile: points this season');

-- Cities per season.
reset role;
update public.profiles set city_id = 5574991 where id = pg_temp.uid(3);   -- has points this season: next season
select is(public.athlete_city_on(pg_temp.uid(3), (now() at time zone 'UTC')::date), 5419384::bigint,
  'moving mid-season after earning points: still Denver this season');
select is(public.athlete_city_on(pg_temp.uid(3), public.season_end_of((now() at time zone 'UTC')::date) + 1), 5574991::bigint,
  'and Boulder from the first day of next season');
update public.profiles set city_id = 6167865 where id = pg_temp.uid(8);   -- no points this season: straight away
select is(public.athlete_city_on(pg_temp.uid(8), (now() at time zone 'UTC')::date), 6167865::bigint,
  'no points this season yet: the new city applies now');

set local role authenticated;
select set_config('request.jwt.claims', json_build_object('sub', pg_temp.uid(1))::text, true);
select results_eq($$select city, from_season from public.set_squad_home_city(5574991)$$,
  $$values ('Boulder, Colorado'::text, public.season_year_of(public.season_end_of((now() at time zone 'UTC')::date) + 1))$$,
  'a captain''s new home city starts next season');
select results_eq($$select city_id, next_city_id, next_from_date, next_season_name from public.my_squad_home_city()$$,
  $$values (5419384::bigint, 5574991::bigint, public.season_end_of((now() at time zone 'UTC')::date) + 1,
            public.period_name(public.season_id_of(public.season_end_of((now() at time zone 'UTC')::date) + 1)))$$,
  'the plan shows the date and name of the season it starts');
select is((select count(*)::int from public.set_squad_home_city(5419384)), 0, 'choosing the current city cancels the plan');
select is((select next_city_id from public.my_squad_home_city()), null::bigint, 'no plan left');

set local role anon;
select throws_ok($$select * from public.leaderboard('athletes', 'city', 'this_month')$$, '42501', null, 'visitors cannot read boards');

select * from finish();
rollback;
