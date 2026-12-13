-- Heart rate on Apple Health workouts (Caleb, 2026-12-13).
--
-- 1. Bug: import_health_workout stored heart-rate coverage 1.0 (100%) for a record with NO heart rate,
--    because least(1, null) is 1 in Postgres. A made-up measurement (docs/data-integrity.md). The import is
--    redefined with the same guard attach_workout_evidence always had; nothing else in it changes.
-- 2. Repair: those invented coverage rows are deleted and their workouts rescored. They never earned points
--    (the heart-rate range check failed on the missing readings), so no award changes.
-- 3. Re-checking heart rate: when Apple Health's heart-rate access was off, a workout's record arrived
--    without any. Once the person turns access on, recheck_workout_heart_rate adds the heart rate for the
--    SAME record, once, within 7 days, and the workout is rescored by the same rules. It never replaces
--    heart rate already stored and never changes anything else about the record.
--
-- destructive-ok: deletes only workout_metrics rows 'hr_coverage' from Apple Health whose evidence has no
-- heart rate (values that were never measured).

-- 1. The import, fixed ----------------------------------------------------------------------------------

create or replace function public.import_health_workout(evidence jsonb, activity text)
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
    -- least() skips a null, so without the guard a record with no heart rate got coverage 1 (bug fixed here).
    ('hr_coverage', case when evidence ->> 'hr_minutes' is not null
       then round(least(1, (evidence ->> 'hr_minutes')::numeric * 60 / extract(epoch from ended - started)), 3) end)
  ) as x (metric, value)
  where x.value is not null;
  return query select s.id, 'imported'::text;
end;
$$;

-- 2. Repair -------------------------------------------------------------------------------------------

do $$
declare
  w uuid;
begin
  for w in
    delete from public.workout_metrics m
    using public.workout_evidence e
    where m.metric = 'hr_coverage' and m.source = e.provider and m.session_id = e.session_id
      and e.hr_minutes is null
    returning m.session_id
  loop
    perform public.score_workout_day(w);
  end loop;
end;
$$;

-- 3. Re-checking heart rate -----------------------------------------------------------------------------
-- heart: { provider, id, hr_samples, hr_minutes, hr_min, hr_avg, hr_max } for the record already attached.
-- Errors (P0001): workout_not_found, evidence_not_found, already_has_heart_rate, recheck_window_closed,
-- invalid_evidence.

create function public.recheck_workout_heart_rate(session_id uuid, heart jsonb)
returns public.workout_evidence
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := public.require_user_uid();
  s public.workout_sessions;
  ev public.workout_evidence;
  h record;
  result public.workout_evidence;
begin
  select * into s from public.workout_sessions w
    where w.id = recheck_workout_heart_rate.session_id and w.user_id = uid for update;
  if s.id is null then
    raise exception 'workout_not_found' using errcode = 'P0001';
  end if;

  begin
    select * into strict h from jsonb_to_record(heart) as r (
      provider text, id text, hr_samples int, hr_minutes int, hr_min numeric, hr_avg numeric, hr_max numeric);
  exception when others then
    raise exception 'invalid_evidence' using errcode = 'P0001';
  end;

  select * into ev from public.workout_evidence x
    where x.session_id = s.id and x.provider = h.provider and x.external_record_id = h.id;
  if ev.id is null then
    raise exception 'evidence_not_found' using errcode = 'P0001';
  end if;
  if ev.hr_samples is not null then
    raise exception 'already_has_heart_rate' using errcode = 'P0001';
  end if;
  -- The same 7 days an import allows: the season and weekly goals are about now.
  if s.ended_at is null or s.ended_at < now() - interval '7 days' then
    raise exception 'recheck_window_closed' using errcode = 'P0001';
  end if;
  if h.hr_samples is null or h.hr_samples < 1 or h.hr_minutes is null or h.hr_min is null or h.hr_avg is null or h.hr_max is null
     or h.hr_min > h.hr_avg or h.hr_avg > h.hr_max then
    raise exception 'invalid_evidence' using errcode = 'P0001';
  end if;

  begin
    update public.workout_evidence x
      set hr_samples = h.hr_samples, hr_minutes = h.hr_minutes, hr_min = h.hr_min, hr_avg = h.hr_avg, hr_max = h.hr_max
      where x.id = ev.id
      returning * into result;
  exception when check_violation or not_null_violation or data_exception then
    raise exception 'invalid_evidence' using errcode = 'P0001';
  end;

  -- Writing the measurements rescores the day (workout_metrics_rescore), by the same rules as ever.
  insert into public.workout_metrics (session_id, metric, value, source, provenance)
  select s.id, x.metric, x.value, result.provider, 'synced'
  from (values
    ('avg_heart_rate', result.hr_avg),
    ('max_heart_rate', result.hr_max),
    ('hr_coverage', round(least(1, result.hr_minutes * 60 / extract(epoch from s.ended_at - s.started_at)), 3))
  ) as x (metric, value)
  where x.value is not null
  on conflict on constraint workout_metrics_pkey do update set value = excluded.value, computed_at = now();

  return result;
end;
$$;

revoke all on function public.recheck_workout_heart_rate(uuid, jsonb) from public, anon, authenticated;
grant execute on function public.recheck_workout_heart_rate(uuid, jsonb) to authenticated;
