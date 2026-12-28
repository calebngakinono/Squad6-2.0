begin;
select plan(56);

-- Four separate switches: points, ranked play, titles, sponsored rewards; plus the extra points for a long day
-- (20261223020000_competition_switches.sql).

-- Reopened inside this test only (rolled back): the hourly job may already have closed the seasons used here.
update public.competition_periods set finalized_at = null, ranked = false, titles = false;

insert into auth.users (id, email)
select ('00000000-0000-0000-0000-0000000008' || n)::uuid, 'switch' || n || '@example.com' from unnest(array['a1', 'b1', 'c1', 'd1']) n;
update public.profiles set display_name = 'Switch' where id::text like '00000000-0000-0000-0000-0000000008%';
create function pg_temp.uid(c text) returns uuid language sql as $$ select ('00000000-0000-0000-0000-0000000008' || c)::uuid $$;
create function pg_temp.wid(n int) returns uuid language sql as $$ select ('80000000-0000-0000-0000-0000000000' || lpad(n::text, 2, '0'))::uuid $$;
-- An hour of yoga with a watch's heart rate: 225 points under v1. Inserting its metrics scores the day.
create function pg_temp.workout(n int, who text, at timestamptz) returns void language plpgsql as $$
begin
  insert into public.workout_sessions (id, user_id, client_session_id, activity, state, started_at, ended_at, active_seconds, home_timezone, local_date, origin)
  values (pg_temp.wid(n), pg_temp.uid(who), gen_random_uuid(), 'yoga', 'submitted', at, at + interval '1 hour', 3600, 'UTC', (at at time zone 'UTC')::date, 'imported');
  insert into public.workout_evidence (session_id, provider, external_record_id, source_bundle_id, started_at, ended_at, overlap, hr_samples, hr_minutes, hr_min, hr_avg, hr_max)
  values (pg_temp.wid(n), 'healthkit', 'HK-S' || n, 'com.example', at, at + interval '1 hour', 1, 500, 58, 80, 110, 140);
  insert into public.workout_metrics (session_id, metric, value, source, provenance)
  values (pg_temp.wid(n), 'platform_overlap', 1, 'healthkit', 'synced'), (pg_temp.wid(n), 'hr_coverage', 0.97, 'healthkit', 'synced');
end $$;
create function pg_temp.pts(who text) returns int language sql as $$
  select coalesce(sum(points), 0)::int from public.points_ledger where user_id = pg_temp.uid(who) $$;
create function pg_temp.switch(name text, value text) returns void language sql as $$
  select public.set_competition_switch(name, value, 'Checked in a test', 'Test') $$;
create function pg_temp.flags(p text) returns text language sql as $$
  select ranked || '/' || titles from public.competition_periods where id = p $$;
-- The first day of the month after next: safely in the future everywhere.
create function pg_temp.ahead() returns date language sql as $$ select (date_trunc('month', now() at time zone 'UTC') + interval '2 months')::date $$;
set constraints all immediate;

-- Everything starts off --------------------------------------------------------------------------------------
select is((select points_paused || ' ' || coalesce(ranked_from::text, '-') || ' ' || coalesce(titles_from::text, '-') || ' ' || sponsored_enabled || ' ' || second_tier_enabled
  from public.competition_settings), 'false - - false false', 'nothing competitive is on by default');
select is((select count(*)::int from public.competition_periods where (ranked or titles) and starts_on > current_date), 0, 'periods to come are practice');

-- They only go on in order --------------------------------------------------------------------------------------
select throws_ok($$select pg_temp.switch('ranked_from', pg_temp.ahead()::text)$$, 'P0001', 'scoring_is_off', 'ranked play needs scoring');
alter table public.scoring_rule_versions disable trigger user;
update public.scoring_rule_versions set active_from = '2026-01-01' where version = 'v1';
alter table public.scoring_rule_versions enable trigger user;
select is((select count(*)::int from public.competition_periods where ranked or titles), 0, 'switching points on starts no ranked play and no titles');
select throws_ok($$select pg_temp.switch('titles_from', pg_temp.ahead()::text)$$, 'P0001', 'titles_need_ranked_play', 'titles need ranked play');
select throws_ok($$select pg_temp.switch('sponsored_enabled', 'true')$$, 'P0001', 'needs_a_migration', 'sponsored rewards can''t be switched on at all');
select throws_ok($$update public.competition_settings set sponsored_enabled = true$$, '23514', null, 'not even in the table');
select throws_ok($$select pg_temp.switch('ranked_from', current_date::text)$$, 'P0001', 'date_must_be_ahead', 'nothing becomes official today or in the past');
select throws_ok($$select pg_temp.switch('prizes', 'true')$$, 'P0001', 'unknown_switch', 'unknown switches are refused');
select throws_ok($$select public.set_competition_switch('ranked_from', pg_temp.ahead()::text, ' ', 'Test')$$, 'P0001', 'reason_required', 'every change needs a reason');

select lives_ok($$select pg_temp.switch('ranked_from', pg_temp.ahead()::text)$$, 'ranked play from a day ahead');
select is(pg_temp.flags(public.month_id_of(pg_temp.ahead())), 'true/false', 'that month will be ranked, without titles');
select is(pg_temp.flags(public.month_id_of(pg_temp.ahead() - 1)), 'false/false', 'the month before stays practice');
select is(pg_temp.flags(public.month_id_of(current_date)), 'false/false', 'and so does the running one');
select throws_ok($$select pg_temp.switch('titles_from', (pg_temp.ahead() - 1)::text)$$, 'P0001', 'titles_need_ranked_play', 'titles can''t start before ranked play');
select lives_ok($$select pg_temp.switch('titles_from', (pg_temp.ahead() + interval '1 month')::date::text)$$, 'titles a month later');
select is(pg_temp.flags(public.month_id_of(pg_temp.ahead())) || ' ' || pg_temp.flags(public.month_id_of((pg_temp.ahead() + interval '1 month')::date)), 'true/false true/true',
  'each period gets its own answer');
select throws_ok($$select pg_temp.switch('ranked_from', null)$$, 'P0001', 'titles_need_ranked_play', 'ranked play can''t go off under planned titles');
-- A period created later follows the switches.
select public.ensure_competition_periods((current_date + interval '2 years')::date);
select is((select ranked || '/' || titles from public.competition_periods order by starts_on desc limit 1), 'true/true', 'periods created later follow the switches');
select lives_ok($$select pg_temp.switch('titles_from', null)$$, 'titles off again');
select lives_ok($$select pg_temp.switch('ranked_from', null)$$, 'and ranked play off again');
select is((select count(*)::int from public.competition_periods where ranked or titles), 0, 'periods to come are practice again');
-- A period that has started is never changed by a switch.
update public.competition_periods set ranked = true, titles = true where id = public.month_id_of(current_date);
select pg_temp.switch('ranked_from', pg_temp.ahead()::text), pg_temp.switch('ranked_from', null);
select is(pg_temp.flags(public.month_id_of(current_date)), 'true/true', 'a running period keeps what it started with');

-- The extra points for a long day ---------------------------------------------------------------------------------
select throws_ok($$insert into public.scoring_rule_versions (version, config) values ('v7', '{"second_tier_max": 20}')$$, 'P0001', 'second_tier_is_off',
  'a version that pays them is refused while their switch is off');
select lives_ok($$insert into public.scoring_rule_versions (version, config) values ('v7', '{"second_tier_max": 0}')$$, 'one that doesn''t is fine');
select lives_ok($$select pg_temp.switch('second_tier_enabled', 'true')$$, 'the switch itself works');
select lives_ok($$update public.scoring_rule_versions set config = '{"second_tier_max": 20}' where version = 'v7'$$, 'and then allows such a version');
select throws_ok($$select pg_temp.switch('second_tier_enabled', 'false')$$, 'P0001', 'rule_version_in_use', 'it can''t go off under a version that pays them');

-- Pause: a and b train the same days. a's middle day falls in the pause. -----------------------------------------------
select pg_temp.workout(1, 'a1', '2026-06-01 10:00+00'), pg_temp.workout(2, 'b1', '2026-06-01 10:00+00');
select pg_temp.workout(3, 'b1', '2026-06-02 10:00+00'), pg_temp.workout(4, 'b1', '2026-06-02 18:00+00');
select pg_temp.switch('points_paused', 'true');
select pg_temp.workout(5, 'a1', '2026-06-02 10:00+00');
select is(pg_temp.pts('a1'), 225, 'a workout during a pause is saved but not scored');
select is((select count(*)::int from public.workout_scores where session_id = pg_temp.wid(5)), 0, 'and gets no result yet, under any version');
delete from public.workout_metrics where session_id = pg_temp.wid(1) and metric = 'hr_coverage';
select public.score_day(pg_temp.uid('a1'), '2026-06-01'), public.score_day(pg_temp.uid('a1'), '2026-06-01');
select is(pg_temp.pts('a1'), 225, 'points from before the pause stay as they are');
insert into public.workout_metrics (session_id, metric, value, source, provenance) values (pg_temp.wid(1), 'hr_coverage', 0.97, 'healthkit', 'synced');
select is((select count(*)::int from public.scoring_waiting_days where user_id = pg_temp.uid('a1') and resolved_at is null), 2, 'each day waits once, however often it is asked for');
select throws_ok($$select public.release_waiting_days(true, 'Too early', 'Test')$$, 'P0001', 'points_are_paused', 'nothing is released during the pause');
select throws_ok($$select public.finalize_month('2026-06')$$, 'P0001', 'days_are_waiting', 'a period can''t close while its days wait');
select throws_ok($$select public.finalize_season('2026-summer')$$, 'P0001', 'days_are_waiting', 'nor can its season');
select lives_ok($$select public.finalize_due_periods()$$, 'the hourly job closes the others and moves on');
select is((select count(*)::int from public.competition_periods where id in ('2026-06', '2026-summer') and finalized_at is null), 2, 'and leaves those open');

select pg_temp.switch('points_paused', 'false');
select pg_temp.workout(6, 'a1', '2026-06-02 18:00+00');
select is(pg_temp.pts('a1'), 225, 'switching points back on pays nothing by itself');
select pg_temp.workout(7, 'c1', '2026-06-03 10:00+00');
select is(pg_temp.pts('c1'), 225, 'days that never waited are scored as usual');
select is(public.release_waiting_days(true, 'Fixed, pay them', 'Test'), 2, 'a person releases the waiting days');
select is(pg_temp.pts('a1'), pg_temp.pts('b1'), 'then the points are exactly those of someone who had no pause');
select is(public.release_waiting_days(true, 'Once more', 'Test'), 0, 'releasing again does nothing');
select public.score_day(pg_temp.uid('a1'), '2026-06-02');
select is(pg_temp.pts('a1'), pg_temp.pts('b1'), 'and neither does scoring the day again');

-- Or the decision is not to pay them.
select pg_temp.switch('points_paused', 'true');
select pg_temp.workout(8, 'd1', '2026-06-04 10:00+00');
select pg_temp.switch('points_paused', 'false');
select is(public.release_waiting_days(false, 'Announced as a break', 'Test'), 1, 'waiting days can also be left unpaid');
select public.score_day(pg_temp.uid('d1'), '2026-06-04');
select is(pg_temp.pts('d1'), 0, 'and then stay unpaid, whatever arrives later');
select pg_temp.switch('points_paused', 'true');
select public.score_day(pg_temp.uid('d1'), '2026-06-04');
select pg_temp.switch('points_paused', 'false');
select is(public.release_waiting_days(true, 'After another pause', 'Test') + pg_temp.pts('d1'), 0, 'also after another pause');

-- Closing: practice, ranked without titles, and titles ---------------------------------------------------------------------
update public.profile_private set home_timezone = 'UTC' where user_id::text like '00000000-0000-0000-0000-0000000008%';
insert into public.athlete_home_cities (user_id, from_season, from_date, city_id)
select id, 2026, '2026-06-01', 5780993 from auth.users where id::text like '00000000-0000-0000-0000-0000000008%' on conflict do nothing;
create function pg_temp.awards() returns int language sql as $$
  select ((select count(*) from public.athlete_achievements a join public.achievement_definitions d on d.key = a.definition_key where d.kind in ('monthly_award', 'championship'))
        + (select count(*) from public.squad_achievements))::int $$;
select is(public.finalize_season('2026-summer'), 0, 'a practice season closes without a single award');
select is(pg_temp.awards(), 0, 'and neither did its months');
select ok((select count(*) from public.season_standings where period_id = '2026-summer') > 0, 'its standings are frozen all the same');
select throws_ok($$select public.set_period_titles('2026-summer', true, 'Make it count after all', 'Test')$$, 'P0001', 'period_is_practice',
  'a practice season can never become official');
-- Ranked, but its titles were held back before it closed.
update public.competition_periods set ranked = true where id = '2026-summer';
select ok(public.set_period_titles('2026-summer', true, 'Reviewed, give them', 'Test') > 0, 'held-back championships can be given later, from the frozen standings');
select throws_ok($$select public.set_period_titles('2026-summer', false, 'Take them back', 'Test')$$, 'P0001', 'titles_already_given', 'but not taken back this way');

-- Who may do what -------------------------------------------------------------------------------------------------------------------
select ok((select count(*) from public.competition_settings_log where reason = 'Checked in a test' and changed_by = 'Test') >= 10, 'every change is written down');
select throws_ok($$delete from public.competition_settings_log$$, 'P0001', 'log_is_append_only', 'and stays written down');
select set_config('request.jwt.claims', json_build_object('sub', pg_temp.uid('a1'), 'role', 'authenticated')::text, true);
set local role authenticated;
select is((select ranked || '/' || titles || '/' || points_paused from public.competition_now() where kind = 'season'), 'false/false/false', 'the app can see whether a season is official');
select throws_ok($$select public.set_competition_switch('points_paused', 'true', 'Because I can', 'Me')$$, '42501', null, 'athletes can''t change a switch');
reset role;

select * from finish();
rollback;
