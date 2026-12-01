-- Strength plans (2026-12-01). The suggested or custom workout plan lives on the phone; only sets the
-- athlete marks done reach the server, exactly as before, so scoring does not change. Two additions:
--
-- 1. Timed sets (a plank, a wall sit): a set records either reps or a duration in seconds, never both.
-- 2. Correcting a set while the workout is open (wrong reps or weight). The correction keeps the set's
--    original time, so a fix never looks like a burst of new sets to the live-set-log check.
--
-- destructive-ok: drops and recreates log_strength_set() only to add the optional duration_s argument
-- (same name, same existing arguments, so app builds that don't send it keep working). No data is removed.

alter table public.strength_sets
  alter column reps drop not null,
  add column duration_s int check (duration_s between 1 and 3600),
  add constraint strength_sets_reps_or_duration check ((reps is null) <> (duration_s is null));

comment on column public.strength_sets.duration_s is
  'Seconds held, for timed exercises (planks). Set exactly one of reps and duration_s. Entered manually.';

drop function public.log_strength_set(uuid, uuid, text, int, numeric, timestamptz);

create function public.log_strength_set(
  session_id uuid,
  client_set_id uuid,
  exercise text,
  reps int,
  weight_kg numeric default null,
  client_at timestamptz default null,
  duration_s int default null
)
returns public.strength_sets
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := public.require_user_uid();
  s public.workout_sessions;
  existing public.strength_sets;
  clamped record;
  result public.strength_sets;
begin
  select * into s from public.workout_sessions w where w.id = log_strength_set.session_id and w.user_id = uid;
  if s.id is null then
    raise exception 'workout_not_found' using errcode = 'P0001';
  end if;

  select * into existing from public.strength_sets x
  where x.session_id = s.id and x.client_set_id = log_strength_set.client_set_id;
  if existing.id is not null then
    return existing;
  end if;

  if s.state not in ('active', 'paused', 'submitted')
     or (s.state = 'submitted' and s.ended_at < now() - interval '1 hour') then
    raise exception 'set_window_closed' using errcode = 'P0001';
  end if;

  select * into clamped from public.workout_clamp(log_strength_set.client_at, s.started_at);

  insert into public.strength_sets
    (session_id, client_set_id, exercise, reps, duration_s, weight_kg, client_at, effective_at, offline, after_finish)
  values (s.id, log_strength_set.client_set_id, btrim(log_strength_set.exercise), log_strength_set.reps,
          log_strength_set.duration_s, log_strength_set.weight_kg, log_strength_set.client_at, clamped.effective,
          clamped.offline, s.state = 'submitted')
  returning * into result;
  return result;
end;
$$;

-- Corrects a set's details while the workout is open. Its time (effective_at) and flags never change.
create function public.update_strength_set(
  session_id uuid,
  set_id uuid,
  exercise text,
  reps int,
  weight_kg numeric default null,
  duration_s int default null
)
returns public.strength_sets
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := public.require_user_uid();
  result public.strength_sets;
begin
  update public.strength_sets x
  set exercise = btrim(update_strength_set.exercise),
      reps = update_strength_set.reps,
      duration_s = update_strength_set.duration_s,
      weight_kg = update_strength_set.weight_kg
  from public.workout_sessions s
  where x.id = update_strength_set.set_id and x.session_id = update_strength_set.session_id
    and s.id = x.session_id and s.user_id = uid and s.state in ('active', 'paused') and x.deleted_at is null
  returning x.* into result;
  if result.id is null then
    raise exception 'set_window_closed' using errcode = 'P0001';
  end if;
  return result;
end;
$$;

revoke all on function
  public.log_strength_set(uuid, uuid, text, int, numeric, timestamptz, int),
  public.update_strength_set(uuid, uuid, text, int, numeric, int)
from public, anon, authenticated;

grant execute on function
  public.log_strength_set(uuid, uuid, text, int, numeric, timestamptz, int),
  public.update_strength_set(uuid, uuid, text, int, numeric, int)
to authenticated;
