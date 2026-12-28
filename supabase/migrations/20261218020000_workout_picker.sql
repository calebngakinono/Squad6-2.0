-- Training methods (Caleb, 2026-12-18): the training program is Gym or Bodyweight (calisthenics), chosen once in
-- the program setup. Other sports are not started in Squad Six; they arrive from Apple Health / Health Connect.
--
-- Calisthenics is not a new scoring activity: a bodyweight program's workout is a strength workout (activity
-- 'strength', same rules, same set log) shown as "Calisthenics" through workout_sessions.activity_name (added for
-- imported workout names). start_workout is replaced, not duplicated: the same function with one more optional
-- argument, so installed app builds that call it without `variant` work unchanged.

drop function public.start_workout(uuid, text, timestamptz, text);

create function public.start_workout(
  client_session_id uuid,
  activity text,
  client_started_at timestamptz default null,
  device_id text default null,
  variant text default null
)
returns public.workout_sessions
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
    (select m.squad_id from public.squad_members m where m.user_id = uid and m.left_at is null),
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

revoke all on function public.start_workout(uuid, text, timestamptz, text, text) from public, anon, authenticated;
grant execute on function public.start_workout(uuid, text, timestamptz, text, text) to authenticated;
