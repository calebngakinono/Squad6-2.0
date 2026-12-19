begin;
select plan(44);

-- Start from periods nobody has closed. The hourly job (squadsix-finalize-periods) closes past months and seasons
-- on its own, so on a database that has been up past :17 they are already closed and the results would depend on
-- the clock. Undone with the rest of the test (rollback).
update public.competition_periods set finalized_at = null;
delete from public.season_standings;
delete from public.athlete_achievements a using public.achievement_definitions d
where d.key = a.definition_key and d.kind in ('monthly_award', 'championship');
delete from public.squad_achievements a using public.achievement_definitions d
where d.key = a.definition_key and d.kind in ('monthly_award', 'championship');

-- Season of a date: every boundary, Winter across the year change, leap years.
select is(public.season_id_of('2026-11-30'), '2026-fall', 'Nov 30 is the last day of Fall');
select is(public.season_id_of('2026-12-01'), '2027-winter', 'Dec 1 starts Winter, named by the year it ends');
select is(public.season_id_of('2026-12-31'), '2027-winter', 'New Year''s Eve is in Winter 2027');
select is(public.season_id_of('2027-01-01'), '2027-winter', 'New Year''s Day is still Winter 2027');
select is(public.season_id_of('2027-02-28'), '2027-winter', 'Feb 28 2027 ends Winter (not a leap year)');
select is(public.season_id_of('2027-03-01'), '2027-spring', 'Mar 1 starts Spring');
select is(public.season_id_of('2027-05-31'), '2027-spring', 'May 31 ends Spring');
select is(public.season_id_of('2027-06-01'), '2027-summer', 'Jun 1 starts Summer');
select is(public.season_id_of('2027-08-31'), '2027-summer', 'Aug 31 ends Summer');
select is(public.season_id_of('2027-09-01'), '2027-fall', 'Sep 1 starts Fall');
select is(public.season_id_of('2028-02-29'), '2028-winter', 'leap day is in Winter 2028');

select is(public.season_start_of('2027-01-15'), '2026-12-01'::date, 'Winter 2027 started on Dec 1 2026');
select is(public.season_end_of('2026-12-15'), '2027-02-28'::date, 'Winter 2027 ends Feb 28');
select is(public.season_end_of('2028-01-15'), '2028-02-29'::date, 'Winter 2028 ends on the leap day');
select is(public.season_end_of('2027-04-10'), '2027-05-31'::date, 'Spring ends May 31');
select is(public.season_end_of('2027-10-10'), '2027-11-30'::date, 'Fall ends Nov 30');
select is(public.month_id_of('2026-12-17'), '2026-12', 'month id');

select results_eq($$select kind, starts_on, ends_on from public.period_bounds('2027-winter')$$,
  $$values ('season'::text, '2026-12-01'::date, '2027-02-28'::date)$$, 'bounds of Winter 2027');
select results_eq($$select kind, starts_on, ends_on from public.period_bounds('2028-02')$$,
  $$values ('month'::text, '2028-02-01'::date, '2028-02-29'::date)$$, 'bounds of a leap February');
select throws_ok($$select * from public.period_bounds('2027-autumn')$$, 'P0001', 'invalid_period', 'unknown ids are refused');
select is(public.period_name('2027-winter'), 'Winter 2027', 'season name');
select is(public.period_name('2026-12'), 'December 2026', 'month name');

-- Results become final only after the period is over in the latest time zone, plus the grace period.
select is(public.period_final_at('2026-12'), '2027-01-09 12:00:00+00'::timestamptz, 'a month is final 8 days after it ends everywhere');
select is(public.period_final_at('2027-winter'), '2027-03-15 12:00:00+00'::timestamptz, 'a season is final 14 days after it ends everywhere');

-- Periods are created ahead of time, and creating them again changes nothing.
select ok(exists (select 1 from public.competition_periods where id = '2027-winter' and kind = 'season'
                    and starts_on = '2026-12-01' and ends_on = '2027-02-28' and year = 2027 and season_type = 'winter'),
          'the current season exists');
select is(public.ensure_competition_periods('2030-06-15'::date) > 0, true, 'more periods are added when asked for later dates');
select is(public.ensure_competition_periods('2030-06-15'::date), 0, 'running it again adds nothing (idempotent)');
select ok(exists (select 1 from public.competition_periods where id = '2030-fall'), 'the season after the requested date exists too');
select is((select count(*)::int from public.competition_periods p where p.kind = 'season'
            and p.ends_on <> (p.starts_on + interval '3 months')::date - 1), 0, 'every season is three whole months');
select is((select count(*)::int from (select starts_on, lead(starts_on) over (order by starts_on) nxt, ends_on
                                        from public.competition_periods where kind = 'season') s
            where s.nxt is not null and s.nxt <> s.ends_on + 1), 0, 'seasons follow each other with no gap or overlap');

-- Ledger rows carry their month and season, derived from local_date (the date of the workout, not of the sync).
insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000a1', 'a1@example.com');
insert into public.points_ledger (user_id, season, local_date, source_type, source_id, rule_version, kind, points, reason, created_at)
values ('00000000-0000-0000-0000-0000000000a1', 2026, '2026-11-30', 'workout', gen_random_uuid(), 'v1', 'award', 100, 'seasons-test', '2026-12-05');
select results_eq($$select month_id, season_id from public.points_ledger where reason = 'seasons-test'$$,
  $$values ('2026-11'::text, '2026-fall'::text)$$, 'a workout from Nov 30 synced in December stays in Fall and November');
select throws_ok($$update public.points_ledger set season_id = '2027-winter' where reason = 'seasons-test'$$, '428C9', null,
  'the season of a ledger row cannot be set by hand');

-- Reading: signed-in people only, never writing.
set local role anon;
select throws_ok($$select * from public.competition_periods$$, '42501', null, 'visitors cannot read periods');
select throws_ok($$select * from public.competition_now()$$, '42501', null, 'visitors have no current season');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1"}', true);
select ok((select count(*) from public.competition_periods) > 0, 'signed-in athletes can read periods');
select throws_ok($$insert into public.competition_periods (id, kind, year, starts_on, ends_on) values ('2099-01', 'month', 2099, '2099-01-01', '2099-01-31')$$,
  '42501', null, 'athletes cannot add periods');
select throws_ok($$update public.competition_periods set finalized_at = now()$$, '42501', null, 'athletes cannot finalize periods');
select throws_ok($$select public.ensure_competition_periods()$$, '42501', null, 'athletes cannot run the period job');

-- The current season and month in my time zone (Pacific/Kiritimati is UTC+14: already Dec 1 at 10:00 UTC Nov 30).
reset role;
update public.profile_private set home_timezone = 'Pacific/Kiritimati' where user_id = '00000000-0000-0000-0000-0000000000a1';
set local role authenticated;
select results_eq($$select id, name, starts_on, ends_on, days_left, progress, status from public.competition_now('2026-01-15')$$,
  $$values ('2026-winter'::text, 'Winter 2026'::text, '2025-12-01'::date, '2026-02-28'::date, 0, 1.000::numeric, 'closing'::text),
           ('2026-01'::text, 'January 2026'::text, '2026-01-01'::date, '2026-01-31'::date, 0, 1.000::numeric, 'closing'::text)$$,
  'a past period not yet finalized: season first, then month, nothing left, provisional');
select is((select status from public.competition_now('2199-04-01') where kind = 'season'), 'upcoming', 'a future season is upcoming');
select ok((select days_left = ends_on - today and progress > 0 and progress <= 1 from public.competition_now() where kind = 'season'),
          'days left and progress are measured from today');
select is((select id from public.competition_now() where kind = 'season'),
          public.season_id_of((now() at time zone 'Pacific/Kiritimati')::date), 'today follows my home time zone');
select ok((select status from public.competition_now() where kind = 'month') in ('active'), 'the current month is active');
select is((select count(*)::int from public.competition_now()), 2, 'one season and one month');

select * from finish();
rollback;
