-- Import integrity (scoring v2, 2026-12-23). Three things went wrong when a workout reached us late:
--
--   1. It counted for the squad the athlete is in *now*. Someone who changed squads and then synced their watch brought old
--      workouts to the new squad. It now counts for the squad at the start of the workout, or for none. The same goes for a
--      workout started offline.
--   2. A watch record was only accepted as evidence for 24 hours, though imports were accepted for 7 days. Now 7 days for
--      both. A record that arrives as an import but belongs to a workout already here is attached to it, not dropped.
--   3. The record's own active time (without pauses) was lost. It is now stored for scoring v2. v1 keeps its own time rule.
--
-- On existing data: nothing is changed. Workouts already stored keep their squad and points. No activity, day or season is
-- scored again by this migration.

alter table public.workout_evidence add column active_seconds int check (active_seconds between 1 and 86400);
comment on column public.workout_evidence.active_seconds is
  'The record''s own active time, without pauses, as the health platform reports it. Null: sent by an app version that didn''t include it.';

-- The squad an athlete belonged to at a moment (the rule challenge_in_squad_at uses), or null.
create function public.squad_at(target_user uuid, at timestamptz)
returns uuid
language sql
stable
set search_path = ''
as $$
  select m.squad_id from public.squad_members m
  where m.user_id = target_user and m.joined_at <= at and (m.left_at is null or m.left_at > at)
  order by m.joined_at desc limit 1
$$;

-- Never longer than the record itself. Null stays null.
create function public.record_active_seconds(claimed int, started timestamptz, ended timestamptz)
returns int
language sql
immutable
set search_path = ''
as $$
  select case when claimed is not null then least(claimed, floor(extract(epoch from ended - started))::int) end
$$;

revoke all on function public.squad_at(uuid, timestamptz), public.record_active_seconds(int, timestamptz, timestamptz)
  from public, anon, authenticated;

-- Same as before, plus: the squad at the start (matters for an offline start synced later).
create or replace function public.start_workout(client_session_id uuid, activity text, client_started_at timestamp with time zone default NULL::timestamp with time zone, device_id text default NULL::text, variant text default NULL::text)
returns workout_sessions
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := public.require_user_uid();
  existing public.workout_sessions;
  tz text;
  clamped record;
  result public.workout_sessions;
begin
  perform pg_advisory_xact_lock(hashtextextended('workout:' || uid::text, 0));
  perform public.expire_stale_workouts(uid);

  -- Retried start: same client id returns the same session.
  select * into existing from public.workout_sessions s
  where s.user_id = uid and s.client_session_id = start_workout.client_session_id;
  if existing.id is not null then
    return existing;
  end if;

  if exists (select 1 from public.workout_sessions s where s.user_id = uid and s.state in ('active', 'paused')) then
    raise exception 'active_workout_exists' using errcode = 'P0001';
  end if;

  select home_timezone into tz from public.profile_private where user_id = uid;
  if tz is null then
    raise exception 'timezone_required' using errcode = 'P0001';
  end if;

  -- Calisthenics is a style of strength training (Caleb, 2026-12-18): scored by the strength rules, shown by name.
  if start_workout.variant is not null and not (start_workout.variant = 'calisthenics' and start_workout.activity = 'strength') then
    raise exception 'invalid_activity' using errcode = 'P0001';
  end if;

  -- An offline start may be synced late, but never more than the maximum open time ago.
  select * into clamped from public.workout_clamp(client_started_at, now() - public.workout_max_open());

  insert into public.workout_sessions
    (user_id, client_session_id, activity, started_at, home_timezone, local_date, squad_id, device_id, started_offline, activity_name)
  values (
    uid, start_workout.client_session_id, start_workout.activity, clamped.effective, tz,
    (clamped.effective at time zone tz)::date,
    -- Only an offline start is dated back; otherwise a phone clock a little slow could miss a squad just joined.
    public.squad_at(uid, case when clamped.offline then clamped.effective else now() end),
    left(start_workout.device_id, 100),
    clamped.offline,
    case when start_workout.variant = 'calisthenics' then 'Calisthenics' end
  )
  returning * into result;

  insert into public.workout_session_events (session_id, client_event_id, kind, client_at, effective_at, offline, device_id)
  values (result.id, start_workout.client_session_id, 'start', client_started_at, clamped.effective, clamped.offline,
          left(start_workout.device_id, 100));

  return result;
exception
  when check_violation then
    if sqlerrm like '%activity%' then
      raise exception 'invalid_activity' using errcode = 'P0001';
    end if;
    raise;
end;
$$;

-- Same as before, plus: 7 days instead of 24 hours, and the record's active time.
create or replace function public.attach_workout_evidence(session_id uuid, evidence jsonb)
returns workout_evidence
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := public.require_user_uid();
  s public.workout_sessions;
  e record;
  existing public.workout_evidence;
  covered numeric;
  result public.workout_evidence;
begin
  select * into s from public.workout_sessions w where w.id = attach_workout_evidence.session_id and w.user_id = uid for update;
  if s.id is null then
    raise exception 'workout_not_found' using errcode = 'P0001';
  end if;
  if s.state not in ('submitted', 'accepted', 'needs_review', 'rejected') then
    raise exception 'workout_not_finished' using errcode = 'P0001';
  end if;
  -- Watches can take days to sync. The same 7 days as an import and a heart-rate re-check, well before a season locks.
  if s.ended_at < now() - interval '7 days' then
    raise exception 'evidence_window_closed' using errcode = 'P0001';
  end if;

  begin
    select * into strict e from jsonb_to_record(evidence) as r (
      provider text, id text, source_name text, bundle_id text, device_name text, activity text,
      "start" timestamptz, "end" timestamptz, user_entered boolean,
      active_s int, distance_m numeric, energy_kcal numeric, hr_samples int, hr_minutes int, hr_min numeric, hr_avg numeric, hr_max numeric);
  exception when others then
    raise exception 'invalid_evidence' using errcode = 'P0001';
  end;
  if e.provider is null or e.id is null or e.bundle_id is null or e.start is null or e."end" is null or e.user_entered is null then
    raise exception 'invalid_evidence' using errcode = 'P0001';
  end if;

  -- Typed in by hand, or written by Squad Six itself: not independent evidence.
  if e.user_entered then
    raise exception 'manual_record' using errcode = 'P0001';
  end if;
  if lower(e.bundle_id) = 'com.squadsix.app' then
    raise exception 'own_record' using errcode = 'P0001';
  end if;

  select * into existing from public.workout_evidence x where x.provider = e.provider and x.external_record_id = e.id;
  if existing.id is not null then
    if existing.session_id = s.id then
      return existing; -- retried request
    end if;
    raise exception 'evidence_already_used' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.workout_evidence x where x.session_id = s.id and x.provider = e.provider) then
    raise exception 'evidence_already_attached' using errcode = 'P0001';
  end if;

  covered := extract(epoch from least(e."end", s.ended_at) - greatest(e.start, s.started_at));
  if covered is null or covered <= 0 or s.ended_at <= s.started_at then
    raise exception 'no_overlap' using errcode = 'P0001';
  end if;

  begin
    insert into public.workout_evidence
      (session_id, provider, external_record_id, source_name, source_bundle_id, device_name, activity, started_at, ended_at,
       overlap, active_seconds, distance_m, energy_kcal, hr_samples, hr_minutes, hr_min, hr_avg, hr_max)
    values (s.id, e.provider, e.id, left(e.source_name, 100), e.bundle_id, left(e.device_name, 100), left(e.activity, 60),
            e.start, e."end",
            least(1, round(covered / extract(epoch from s.ended_at - s.started_at), 3)),
            public.record_active_seconds(e.active_s, e.start, e."end"), e.distance_m, e.energy_kcal, e.hr_samples, e.hr_minutes, e.hr_min, e.hr_avg, e.hr_max)
    returning * into result;
  exception when check_violation or not_null_violation or data_exception then
    raise exception 'invalid_evidence' using errcode = 'P0001';
  end;

  -- The summary's measurements, labeled with where they came from.
  insert into public.workout_metrics (session_id, metric, value, source, provenance)
  select s.id, x.metric, x.value, result.provider, 'synced'
  from (values
    ('platform_overlap', result.overlap),
    ('distance_m', result.distance_m),
    ('active_energy_kcal', result.energy_kcal),
    ('avg_heart_rate', result.hr_avg),
    ('max_heart_rate', result.hr_max),
    ('hr_coverage', case when result.hr_minutes is not null
       then round(least(1, result.hr_minutes * 60 / extract(epoch from s.ended_at - s.started_at)), 3) end)
  ) as x (metric, value)
  where x.value is not null
  on conflict on constraint workout_metrics_pkey do update set value = excluded.value, computed_at = now();

  return result;
end;
$$;

-- Same as before, plus: the squad at the start, the record's active time, and a record of a workout already here becomes its
-- evidence.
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

  -- The same time as a workout I already have: that one stands, and takes this record as its evidence. Overlap = at least half of the shorter of the two.
  select w.id into existing from public.workout_sessions w
    where w.user_id = uid and w.state not in ('abandoned', 'expired')
      and w.started_at < ended and coalesce(w.ended_at, now()) > started
      and extract(epoch from least(ended, coalesce(w.ended_at, now())) - greatest(started, w.started_at))
          >= 0.5 * least(extract(epoch from ended - started), extract(epoch from coalesce(w.ended_at, now()) - w.started_at))
    order by w.started_at limit 1;
  if existing is not null then
    -- Heart rate only for the shared minutes: what was measured outside the workout confirms nothing. If the workout can't
    -- take the record (still running, or it has one already), it stays as it is.
    begin
      perform public.attach_workout_evidence(w.id, case when evidence ->> 'hr_minutes' is null then evidence else
        jsonb_set(evidence, '{hr_minutes}', to_jsonb(least((evidence ->> 'hr_minutes')::int,
          ceil(extract(epoch from least(ended, w.ended_at) - greatest(started, w.started_at)) / 60)::int))) end)
      from public.workout_sessions w where w.id = existing;
    exception when raise_exception or data_exception then
      null;
    end;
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
          public.squad_at(uid, started),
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
       overlap, active_seconds, distance_m, energy_kcal, hr_samples, hr_minutes, hr_min, hr_avg, hr_max)
    values (s.id, 'healthkit', rec_id, left(evidence ->> 'source_name', 100), evidence ->> 'bundle_id', left(evidence ->> 'device_name', 100),
            left(evidence ->> 'activity', 60), started, ended, 1,
            public.record_active_seconds((evidence ->> 'active_s')::int, started, ended),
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
