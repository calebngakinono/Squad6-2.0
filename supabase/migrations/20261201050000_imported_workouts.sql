-- Imported workouts (Caleb, 2026-12-01): a workout recorded by another app (Ladder, Apple Fitness, a
-- watch) and saved to Apple Health becomes a Squad Six workout when the athlete confirms it, without a
-- live session. It is one more kind of workout, not a separate system: it gets a workout_sessions row
-- (origin 'imported', already finished) with the Apple Health record attached as its evidence, so the same
-- scorer, daily limits, history, weekly goals and squad totals apply.
--
-- Scoring (decision of 2026-12-01): an imported workout earns competitive points only when the record is
-- auto-recorded by another app AND watch data backs it (heart rate covering enough of it, or a GPS
-- route). A bare record is kept as personal activity (history, goals, streaks) with 0 points.
-- Hand-entered records and Squad Six's own are refused, as for evidence.
--
-- No double counting: an Apple Health record backs at most one workout ever (workout_evidence is unique on
-- the record id), and an import that overlaps a workout the athlete already has (live or imported) is
-- answered with that workout instead of creating a second one.
--
-- destructive-ok: deletes only evidence and its metrics for records the owner removed from Apple Health
-- (health_records_removed), then rescores; renames workout_scoring_facts to wrap it (no data).

-- 1. Where a workout came from --------------------------------------------------------------------------

alter table public.workout_sessions
  add column origin text not null default 'live' check (origin in ('live', 'imported'));
comment on column public.workout_sessions.origin is
  'live: recorded in Squad Six. imported: an Apple Health workout from another app, confirmed by the athlete.';

-- 2. Importing ----------------------------------------------------------------------------------------
-- evidence: the same summary as attach_workout_evidence ({ provider, id, source_name?, bundle_id, ... }).
-- Returns the workout and whether it was created now ('imported') or already existed ('already_recorded').
-- Errors (P0001): invalid_evidence, manual_record, own_record, invalid_activity, too_short, too_long,
-- too_old, timezone_required, and attach_workout_evidence's codes.

create function public.import_health_workout(evidence jsonb, activity text)
returns table (session_id uuid, status text)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  uid uuid := public.require_user_uid();
  rec_id text := evidence ->> 'id';
  provider text := evidence ->> 'provider';
  started timestamptz;
  ended timestamptz;
  tz text;
  existing uuid;
  s public.workout_sessions;
begin
  if provider is distinct from 'healthkit' or rec_id is null then
    raise exception 'invalid_evidence' using errcode = 'P0001';
  end if;
  begin
    started := (evidence ->> 'start')::timestamptz;
    ended := (evidence ->> 'end')::timestamptz;
  exception when others then
    raise exception 'invalid_evidence' using errcode = 'P0001';
  end;
  if started is null or ended is null or ended <= started then
    raise exception 'invalid_evidence' using errcode = 'P0001';
  end if;
  if coalesce((evidence ->> 'user_entered')::boolean, true) then
    raise exception 'manual_record' using errcode = 'P0001';
  end if;
  if lower(coalesce(evidence ->> 'bundle_id', '')) = 'com.squadsix.app' then
    raise exception 'own_record' using errcode = 'P0001';
  end if;
  if activity is null or activity not in ('run', 'walk', 'hike', 'cycle', 'swim', 'strength', 'hiit', 'yoga', 'indoor_cardio', 'other') then
    raise exception 'invalid_activity' using errcode = 'P0001';
  end if;
  if ended - started < interval '5 minutes' then
    raise exception 'too_short' using errcode = 'P0001';
  end if;
  if ended - started > public.workout_max_open() then
    raise exception 'too_long' using errcode = 'P0001';
  end if;
  -- Recent workouts only: the season, daily limits and weekly goals are about now, not old history.
  if ended < now() - interval '7 days' or started > now() + interval '5 minutes' then
    raise exception 'too_old' using errcode = 'P0001';
  end if;

  perform pg_advisory_xact_lock(hashtextextended('workout:' || uid::text, 0));

  -- Already backing one of my workouts (imported before, or attached to a live one).
  select x.session_id into existing from public.workout_evidence x
    join public.workout_sessions w on w.id = x.session_id
    where x.provider = 'healthkit' and x.external_record_id = rec_id and w.user_id = uid;
  if existing is not null then
    return query select existing, 'already_recorded'::text;
    return;
  end if;
  if exists (select 1 from public.workout_evidence x where x.provider = 'healthkit' and x.external_record_id = rec_id) then
    raise exception 'evidence_already_used' using errcode = 'P0001';
  end if;

  -- The same time as a workout I already have: that one stands (a live workout picks the record up as
  -- evidence when it finishes). Overlap = at least half of the shorter of the two.
  select w.id into existing from public.workout_sessions w
    where w.user_id = uid and w.state not in ('abandoned', 'expired')
      and w.started_at < ended and coalesce(w.ended_at, now()) > started
      and extract(epoch from least(ended, coalesce(w.ended_at, now())) - greatest(started, w.started_at))
          >= 0.5 * least(extract(epoch from ended - started), extract(epoch from coalesce(w.ended_at, now()) - w.started_at))
    order by w.started_at limit 1;
  if existing is not null then
    return query select existing, 'already_recorded'::text;
    return;
  end if;

  select home_timezone into tz from public.profile_private where user_id = uid;
  if tz is null then
    raise exception 'timezone_required' using errcode = 'P0001';
  end if;

  insert into public.workout_sessions
    (user_id, client_session_id, activity, state, started_at, ended_at, active_seconds, home_timezone, local_date,
     squad_id, device_id, origin)
  values (uid, gen_random_uuid(), activity, 'submitted', started, ended, floor(extract(epoch from ended - started))::int,
          tz, (started at time zone tz)::date,
          (select m.squad_id from public.squad_members m where m.user_id = uid and m.left_at is null),
          'apple-health', 'imported')
  returning * into s;
  insert into public.workout_session_events (session_id, client_event_id, kind, client_at, effective_at, device_id)
  values (s.id, gen_random_uuid(), 'start', started, started, 'apple-health'),
         (s.id, gen_random_uuid(), 'finish', ended, ended, 'apple-health');

  -- The record covers the whole imported workout (overlap 1). Its summary is stored like any evidence
  -- (not through attach_workout_evidence, whose 24-hour window is about live workouts), and writing its
  -- metrics scores the day.
  begin
    insert into public.workout_evidence
      (session_id, provider, external_record_id, source_name, source_bundle_id, device_name, activity, started_at, ended_at,
       overlap, distance_m, energy_kcal, hr_samples, hr_minutes, hr_min, hr_avg, hr_max)
    values (s.id, 'healthkit', rec_id, left(evidence ->> 'source_name', 100), evidence ->> 'bundle_id', left(evidence ->> 'device_name', 100),
            left(evidence ->> 'activity', 60), started, ended, 1,
            (evidence ->> 'distance_m')::numeric, (evidence ->> 'energy_kcal')::numeric, (evidence ->> 'hr_samples')::int,
            (evidence ->> 'hr_minutes')::int, (evidence ->> 'hr_min')::numeric, (evidence ->> 'hr_avg')::numeric,
            (evidence ->> 'hr_max')::numeric);
  exception when check_violation or not_null_violation or data_exception or invalid_text_representation then
    raise exception 'invalid_evidence' using errcode = 'P0001';
  end;
  insert into public.workout_metrics (session_id, metric, value, source, provenance)
  select s.id, x.metric, x.value, 'healthkit', 'synced'
  from (values
    ('platform_overlap', 1::numeric),
    ('distance_m', (evidence ->> 'distance_m')::numeric),
    ('active_energy_kcal', (evidence ->> 'energy_kcal')::numeric),
    ('avg_heart_rate', (evidence ->> 'hr_avg')::numeric),
    ('max_heart_rate', (evidence ->> 'hr_max')::numeric),
    ('hr_coverage', round(least(1, (evidence ->> 'hr_minutes')::numeric * 60 / extract(epoch from ended - started)), 3))
  ) as x (metric, value)
  where x.value is not null;
  return query select s.id, 'imported'::text;
end;
$$;

-- 3. Scoring imported workouts --------------------------------------------------------------------------
-- The evaluator is unchanged for live workouts. For an imported one, its record alone is not enough:
-- heart rate (or a GPS route) must also pass, otherwise it keeps 0 categories and so earns no points.

alter function public.workout_scoring_facts(uuid, jsonb) rename to workout_scoring_facts_base;

create function public.workout_scoring_facts(target uuid, cfg jsonb)
returns jsonb
language plpgsql
stable
set search_path = ''
as $$
declare
  facts jsonb := public.workout_scoring_facts_base(target, cfg);
  cats jsonb := facts -> 'categories';
begin
  if (select origin from public.workout_sessions where id = target) = 'imported'
     and not (cats ? 'heart_rate' or cats ? 'location') then
    facts := jsonb_set(facts, '{categories}', '[]'::jsonb);
    facts := jsonb_set(facts, '{notes}', coalesce(facts -> 'notes', '[]'::jsonb)
      || to_jsonb('Imported workouts earn points with heart rate from a watch. This one counts for your history and weekly goal.'::text));
  end if;
  return facts;
end;
$$;

revoke all on function public.workout_scoring_facts(uuid, jsonb), public.workout_scoring_facts_base(uuid, jsonb) from public, anon, authenticated;

-- 4. A record deleted from Apple Health ------------------------------------------------------------------
-- The phone reports records it saw deleted. An imported workout made from one is withdrawn (its points are
-- taken back by rescoring the day); a live workout just loses that evidence and is rescored.
-- Only my own workouts, and only within 7 days (after that, the season stands).

create function public.health_records_removed(record_ids text[])
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := public.require_user_uid();
  r record;
  n int := 0;
begin
  for r in
    select x.id as evidence_id, w.id, w.origin, w.user_id, w.local_date
    from public.workout_evidence x join public.workout_sessions w on w.id = x.session_id
    where x.provider = 'healthkit' and x.external_record_id = any (record_ids[1:200])
      and w.user_id = uid and w.ended_at > now() - interval '7 days'
  loop
    if r.origin = 'imported' then
      update public.workout_sessions set state = 'abandoned' where id = r.id;
      -- The day's rescore only settles finished workouts, so take this one's points back here, as an
      -- adjustment per rule version (the ledger is never edited, only corrected).
      insert into public.points_ledger (user_id, squad_id, season, local_date, source_type, source_id, rule_version, kind, revision, points, reason)
      select l.user_id, l.squad_id, l.season, l.local_date, 'workout', r.id, l.rule_version, 'adjustment',
             (select count(*) from public.points_ledger x where x.source_type = 'workout' and x.source_id = r.id
                and x.rule_version = l.rule_version and x.kind = 'adjustment') + 1,
             -sum(l.points), 'Withdrawn: removed from Apple Health'
      from public.points_ledger l
      where l.source_type = 'workout' and l.source_id = r.id
      group by l.user_id, l.squad_id, l.season, l.local_date, l.rule_version
      having sum(l.points) <> 0;
      update public.workout_scores
        set status = 'rejected', total = 0, scored_at = now(),
            detail = coalesce(detail, '{}'::jsonb) || jsonb_build_object('reason', 'Removed from Apple Health, so it no longer counts.')
        where session_id = r.id;
    else
      delete from public.workout_metrics where session_id = r.id and source = 'healthkit';
      delete from public.workout_evidence where id = r.evidence_id;
    end if;
    perform public.score_day(r.user_id, r.local_date);
    n := n + 1;
  end loop;
  return n;
end;
$$;

revoke all on function public.import_health_workout(jsonb, text), public.health_records_removed(text[]) from public, anon, authenticated;
grant execute on function public.import_health_workout(jsonb, text), public.health_records_removed(text[]) to authenticated;

-- 5. Notification preferences ----------------------------------------------------------------------------
-- What each person wants to hear about, and when not to (quiet hours, in their home time zone). Read by the
-- phone for local notifications and by the server for pushes. The person edits their own row.

create table public.notification_preferences (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  workout_detection boolean not null default true,
  auto_import boolean not null default false,
  scoring boolean not null default true,
  goal_progress boolean not null default true,
  squad_activity boolean not null default true,
  squad_messages boolean not null default true,
  challenges boolean not null default true,
  reminders boolean not null default false,
  quiet_start time not null default '21:30',
  quiet_end time not null default '07:30',
  updated_at timestamptz not null default now()
);

comment on table public.notification_preferences is
  'Per-person notification choices and quiet hours. Missing row = defaults. Owner reads and writes.';

alter table public.notification_preferences enable row level security;
create policy "notification_preferences: owner reads" on public.notification_preferences
  for select to authenticated using (user_id = (select auth.uid()));
create policy "notification_preferences: owner inserts" on public.notification_preferences
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "notification_preferences: owner updates" on public.notification_preferences
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on public.notification_preferences from anon, authenticated;
grant select, insert, update on public.notification_preferences to authenticated;
