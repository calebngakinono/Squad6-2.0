-- destructive-ok: the only delete is set_workout_place clearing the caller's own workout's place when they ask;
-- applying this migration deletes nothing.
-- Home gyms and training places (v2 workstream 14, 2026-12-19). Where an athlete trains: a training
-- environment, up to five saved places, and which place a workout was done at, optionally checked by the phone's
-- location when the workout starts. Two tables and one column; no existing data changes. Never touches points.
--
-- Privacy (docs/data-integrity.md §3):
-- - Places are the owner's only: nobody else can read them, and they are never shown on Social, in chat or on
--   boards. A place's coordinates are NOT stored here: they stay on the phone (keychain), where the check is done.
-- - The server only learns which saved place a workout was at and whether the phone's check passed. The check is
--   made on the phone, so it is a claim, not evidence: it earns no points and no verification category, and no
--   scoring, challenge or award function reads these tables.

-- 1. Training environment ---------------------------------------------------------------------------------
alter table public.profile_private add column training_environment text
  check (training_environment in ('gym', 'home', 'outdoors', 'mixed'));
comment on column public.profile_private.training_environment is
  'Where the athlete mostly trains: gym, home, outdoors or mixed. Owner-editable; not shown to anyone else.';
grant update (training_environment) on public.profile_private to authenticated;

-- 2. Saved places ---------------------------------------------------------------------------------------
create table public.training_places (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 40),
  kind text not null check (kind in ('gym', 'home', 'outdoors')),
  -- The athlete asked for the location check at workout start (the coordinates are on their phone).
  location_check boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index training_places_user on public.training_places (user_id);
comment on table public.training_places is
  'An athlete''s saved training places (name and kind only; coordinates stay on the phone). Owner only.';

alter table public.training_places enable row level security;
create policy "training_places: owner reads" on public.training_places
  for select to authenticated using (user_id = (select auth.uid()));
create policy "training_places: owner adds" on public.training_places
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "training_places: owner changes" on public.training_places
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "training_places: owner removes" on public.training_places
  for delete to authenticated using (user_id = (select auth.uid()));
revoke all on public.training_places from anon, authenticated;
grant select, delete on public.training_places to authenticated;
grant insert (name, kind, location_check) on public.training_places to authenticated;
grant update (name, kind, location_check) on public.training_places to authenticated;

-- At most five places; names trimmed; updated_at kept.
create function public.training_places_guard()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.name := btrim(new.name);
  new.updated_at := now();
  if tg_op = 'INSERT' then
    perform pg_advisory_xact_lock(hashtextextended('training_places:' || new.user_id, 0));
    if (select count(*) from public.training_places p where p.user_id = new.user_id) >= 5 then
      raise exception 'too_many_places' using errcode = 'P0001';
    end if;
  end if;
  return new;
end;
$$;
revoke all on function public.training_places_guard() from public, anon, authenticated;
create trigger training_places_guard before insert or update on public.training_places
  for each row execute function public.training_places_guard();

-- 3. Where a workout was ------------------------------------------------------------------------------
create table public.workout_places (
  session_id uuid primary key references public.workout_sessions (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  -- Kept with its name if the place is later removed.
  place_id uuid references public.training_places (id) on delete set null,
  place_name text not null,
  place_kind text not null check (place_kind in ('gym', 'home', 'outdoors')),
  -- The phone compared its location with the saved place when the workout started, and it matched.
  location_checked boolean not null default false,
  created_at timestamptz not null default now()
);
create index workout_places_user on public.workout_places (user_id);
comment on table public.workout_places is
  'Which of the owner''s places a workout was at, and whether the phone''s location check passed. Owner only; never points.';

alter table public.workout_places enable row level security;
create policy "workout_places: owner reads" on public.workout_places
  for select to authenticated using (user_id = (select auth.uid()));
revoke all on public.workout_places from anon, authenticated;
grant select on public.workout_places to authenticated;

-- Says where one of my workouts was (null place = nowhere / clear it). location_checked can only be claimed
-- within two hours of the workout's start (the phone checks when it starts); afterwards a place can still be
-- chosen, unchecked. Errors (P0001): workout_not_found, place_not_found.
create function public.set_workout_place(session uuid, place uuid, location_checked boolean default false)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := public.require_user_uid();
  started timestamptz;
  p public.training_places;
begin
  select s.started_at into started from public.workout_sessions s where s.id = session and s.user_id = uid;
  if started is null then
    raise exception 'workout_not_found' using errcode = 'P0001';
  end if;
  if place is null then
    delete from public.workout_places wp where wp.session_id = session;
    return;
  end if;
  select * into p from public.training_places tp where tp.id = place and tp.user_id = uid;
  if p.id is null then
    raise exception 'place_not_found' using errcode = 'P0001';
  end if;
  insert into public.workout_places (session_id, user_id, place_id, place_name, place_kind, location_checked)
  values (session, uid, p.id, p.name, p.kind,
          coalesce(location_checked, false) and p.location_check and now() - started < interval '2 hours')
  on conflict (session_id) do update
    set place_id = excluded.place_id, place_name = excluded.place_name, place_kind = excluded.place_kind,
        location_checked = excluded.location_checked;
end;
$$;
revoke all on function public.set_workout_place(uuid, uuid, boolean) from public, anon;
grant execute on function public.set_workout_place(uuid, uuid, boolean) to authenticated;
