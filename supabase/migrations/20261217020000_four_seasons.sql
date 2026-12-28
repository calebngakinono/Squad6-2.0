-- Four seasons a year (Caleb, 2026-12-17). Replaces the January–December season.
--
--   Winter  December 1 – end of February   (named by the year it ends: Winter 2027 = 2026-12-01 … 2027-02-28)
--   Spring  March 1 – May 31
--   Summer  June 1 – August 31
--   Fall    September 1 – November 30
--
-- Timezone policy (docs/scoring-proposal.md §11): a point belongs to the month and season that contain its
-- ledger row's local_date. For a workout that is the athlete's home-time-zone date when the workout started,
-- locked at start, so a delayed sync, a late import or a daylight-saving change never moves a workout to
-- another period. Everything here is plain calendar arithmetic on dates (no hard-coded years), so leap years,
-- month lengths and year changes come from Postgres's own calendar.
--
-- This migration only adds the calendar, the list of competition periods and two derived ledger columns. Boards,
-- cities and the app switch over in the next migration (four_seasons_boards). Nothing is deleted or rewritten:
-- points_ledger.season (the calendar year) stays as it was, for history and for installed app builds.

-- 1. Calendar --------------------------------------------------------------------------------------------

-- 'winter' | 'spring' | 'summer' | 'fall'
create function public.season_type_of(d date)
returns text
language sql
immutable
parallel safe
set search_path = ''
as $$
  select case
    when extract(month from d) in (12, 1, 2) then 'winter'
    when extract(month from d) between 3 and 5 then 'spring'
    when extract(month from d) between 6 and 8 then 'summer'
    else 'fall' end;
$$;

-- The year a season is named by: the year it ends (only December differs from the date's own year).
create function public.season_year_of(d date)
returns int
language sql
immutable
parallel safe
set search_path = ''
as $$
  select (extract(year from d) + case when extract(month from d) = 12 then 1 else 0 end)::int;
$$;

-- '2027-winter'
create function public.season_id_of(d date)
returns text
language sql
immutable
parallel safe
set search_path = ''
as $$
  select public.season_year_of(d)::text || '-' || public.season_type_of(d);
$$;

-- First day of the season that contains d.
create function public.season_start_of(d date)
returns date
language sql
immutable
parallel safe
set search_path = ''
as $$
  -- Seasons start on the first of Dec, Mar, Jun, Sep: step back 0–2 months to the nearest of those.
  select (date_trunc('month', d) - make_interval(months => (extract(month from d)::int % 3)))::date;
$$;

-- Last day of the season that contains d (February 28 or 29 for winter).
create function public.season_end_of(d date)
returns date
language sql
immutable
parallel safe
set search_path = ''
as $$
  select (public.season_start_of(d) + interval '3 months')::date - 1;
$$;

-- '2026-12'
create function public.month_id_of(d date)
returns text
language sql
immutable
parallel safe
set search_path = ''
as $$
  select to_char(d, 'YYYY-MM');
$$;

-- First and last day of a period from its id ('2027-winter' or '2027-01'). Errors (P0001): invalid_period.
create function public.period_bounds(period_id text)
returns table (kind text, starts_on date, ends_on date)
language plpgsql
immutable
set search_path = ''
as $$
declare
  y int;
  t text;
  start date;
begin
  if period_id ~ '^[0-9]{4}-(0[1-9]|1[0-2])$' then
    start := make_date(split_part(period_id, '-', 1)::int, split_part(period_id, '-', 2)::int, 1);
    return query select 'month'::text, start, (start + interval '1 month')::date - 1;
    return;
  end if;
  if period_id !~ '^[0-9]{4}-(winter|spring|summer|fall)$' then
    raise exception 'invalid_period' using errcode = 'P0001';
  end if;
  y := split_part(period_id, '-', 1)::int;
  t := split_part(period_id, '-', 2);
  start := case t when 'winter' then make_date(y - 1, 12, 1) when 'spring' then make_date(y, 3, 1)
                  when 'summer' then make_date(y, 6, 1) else make_date(y, 9, 1) end;
  return query select 'season'::text, start, public.season_end_of(start);
end;
$$;

-- English display name ('Winter 2027', 'December 2026'). Ids stay language-neutral so regional names can be
-- added later without touching stored data.
create function public.period_name(period_id text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case
    when period_id ~ '^[0-9]{4}-[0-9]{2}$' then
      (array['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October',
             'November', 'December'])[split_part(period_id, '-', 2)::int] || ' ' || split_part(period_id, '-', 1)
    else initcap(split_part(period_id, '-', 2)) || ' ' || split_part(period_id, '-', 1) end;
$$;

-- When a period's results become final, as a moment in time. A period is over everywhere once its last day has
-- ended in the latest time zone (UTC-12, i.e. 12:00 UTC the next day); then late data still has a grace
-- period: imports are accepted for 7 days and evidence rescoring for 24 hours, so months wait 8 days. Seasons
-- wait 14 days, the review window for unusual workouts before champions are final.
create function public.period_final_at(period_id text)
returns timestamptz
language sql
stable
set search_path = ''
as $$
  select ((b.ends_on + 1)::timestamp at time zone 'Etc/GMT+12')
         + make_interval(days => case b.kind when 'month' then 8 else 14 end)
  from public.period_bounds(period_id) b;
$$;

-- 2. Competition periods ------------------------------------------------------------------------------------

-- One row per month and per season. Rows are created ahead of time by ensure_competition_periods() (daily, and
-- on demand), so a new month or season starts on its own: there is no "start" step that can be missed.
-- finalized_at is set exactly once when the period's results are frozen (season archive, monthly awards).
create table public.competition_periods (
  id text primary key check (id ~ '^[0-9]{4}-((0[1-9]|1[0-2])|winter|spring|summer|fall)$'),
  kind text not null check (kind in ('month', 'season')),
  season_type text check (season_type in ('winter', 'spring', 'summer', 'fall')),
  year int not null check (year between 2025 and 2200),
  starts_on date not null,
  ends_on date not null,
  finalized_at timestamptz,
  created_at timestamptz not null default now(),
  check (ends_on > starts_on),
  check ((kind = 'season') = (season_type is not null))
);

comment on table public.competition_periods is
  'Monthly and seasonal competitions. Created ahead by ensure_competition_periods(); finalized once, by the season close job.';

create index competition_periods_by_dates on public.competition_periods (kind, starts_on);

alter table public.competition_periods enable row level security;
create policy "competition_periods: signed in can read"
  on public.competition_periods for select to authenticated using (true);
revoke all on public.competition_periods from anon, authenticated;
grant select on public.competition_periods to authenticated;

-- Creates every month and season from Winter 2026 (2025-12-01) through the one after `through`. Safe to run any
-- number of times, concurrently too (on conflict do nothing).
create function public.ensure_competition_periods(through date default (now() at time zone 'UTC')::date)
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  added int := 0;
  n int;
  last_day date := public.season_end_of(public.season_end_of(through) + 1);
begin
  insert into public.competition_periods (id, kind, season_type, year, starts_on, ends_on)
  select public.month_id_of(m::date), 'month', null, extract(year from m)::int, m::date,
         (m + interval '1 month')::date - 1
  from generate_series(date '2025-12-01', last_day, interval '1 month') m
  on conflict (id) do nothing;
  get diagnostics n = row_count;
  added := added + n;

  insert into public.competition_periods (id, kind, season_type, year, starts_on, ends_on)
  select public.season_id_of(s::date), 'season', public.season_type_of(s::date), public.season_year_of(s::date),
         s::date, public.season_end_of(s::date)
  from generate_series(date '2025-12-01', last_day, interval '3 months') s
  on conflict (id) do nothing;
  get diagnostics n = row_count;
  return added + n;
end;
$$;

revoke all on function public.ensure_competition_periods(date) from public, anon, authenticated;

select public.ensure_competition_periods();
select cron.schedule('squadsix-competition-periods', '5 0 * * *', $$select public.ensure_competition_periods();$$);

-- The caller's current season and month, in their home time zone. status: upcoming | active | closing (over,
-- results still provisional) | final. For another period, pass any date inside it; days_left and progress are
-- always measured from today.
create function public.competition_now(on_date date default null)
returns table (id text, kind text, name text, season_type text, year int, starts_on date, ends_on date,
               today date, days_left int, progress numeric, status text, final_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  with me as (
    select (now() at time zone coalesce(
      (select pp.home_timezone from public.profile_private pp where pp.user_id = public.require_user_uid()),
      'UTC'))::date as today
  ),
  wanted as (
    select public.season_id_of(coalesce(on_date, me.today)) as id, me.today from me
    union all
    select public.month_id_of(coalesce(on_date, me.today)), me.today from me
  )
  select w.id, b.kind, public.period_name(w.id),
         case b.kind when 'season' then public.season_type_of(b.starts_on) end,
         case b.kind when 'season' then public.season_year_of(b.starts_on) else extract(year from b.starts_on)::int end,
         b.starts_on, b.ends_on, w.today,
         least(greatest(b.ends_on - w.today, 0), b.ends_on - b.starts_on),
         round(least(greatest((w.today - b.starts_on + 1)::numeric / (b.ends_on - b.starts_on + 1), 0), 1), 3),
         case when p.finalized_at is not null then 'final'
              when w.today > b.ends_on then 'closing'
              when w.today < b.starts_on then 'upcoming'
              else 'active' end,
         public.period_final_at(w.id)
  from wanted w
  cross join lateral public.period_bounds(w.id) b
  left join public.competition_periods p on p.id = w.id
  order by b.kind desc;  -- season first, then month
$$;

revoke all on function public.competition_now(date) from public, anon;
grant execute on function public.competition_now(date) to authenticated;

-- 3. Ledger: every row knows its month and season ---------------------------------------------------------

-- Derived from local_date, so they can never disagree with it, and indexed for the monthly / seasonal boards.
alter table public.points_ledger
  add column month_id text generated always as (public.month_id_of(local_date)) stored,
  add column season_id text generated always as (public.season_id_of(local_date)) stored;

create index points_ledger_by_user_month on public.points_ledger (user_id, month_id);
create index points_ledger_by_user_season on public.points_ledger (user_id, season_id);
create index points_ledger_by_squad_month on public.points_ledger (squad_id, month_id) where squad_id is not null;
create index points_ledger_by_squad_season on public.points_ledger (squad_id, season_id) where squad_id is not null;
create index points_ledger_by_season on public.points_ledger (season_id);
create index points_ledger_by_month on public.points_ledger (month_id);

comment on column public.points_ledger.season is
  'Legacy: calendar year of local_date (the January–December season used until 2026-12-17). Use season_id.';
comment on column public.points_ledger.season_id is
  'Competition season of local_date, e.g. 2027-winter (four seasons a year since 2026-12-17).';
comment on column public.points_ledger.month_id is 'Competition month of local_date, e.g. 2026-12.';
