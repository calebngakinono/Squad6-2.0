-- Squad pictures and certified athletes (Caleb, 2026-12-09). This migration removes no existing data.
--
-- Squad picture: the captain sets or removes it; every signed-in athlete can see it (squads are public to
-- signed-in athletes on the standings already), and anyone can report it. Files live in a private bucket,
-- squad-avatars/<squad id>/<random>.jpg, readable only while the file is a squad's current picture (the
-- captain can always read the folder, to tidy up). Same rules as profile pictures: JPEG only, re-encoded on
-- the phone with its metadata stripped, and every write goes through a function.
--
-- Certified: a check next to an athlete's name in Social (Caleb chose "badge only": no extra reach or
-- powers). Only an operator grants it, in the SQL editor:
--   update public.profiles set certified_at = now() where id = '<athlete id>';
-- Athletes can't set it on themselves (not in the column grants) and app code only reads it.

-- 1. Columns -------------------------------------------------------------------------------------

alter table public.squads add column photo_path text check (char_length(photo_path) <= 200);
comment on column public.squads.photo_path is 'Current squad picture in the squad-avatars bucket. Set only through set_squad_photo.';
create index squads_photo_path on public.squads (photo_path) where photo_path is not null;

alter table public.profiles add column certified_at timestamptz;
comment on column public.profiles.certified_at is
  'When an operator certified this athlete (a badge in Social). Set by operators only; never by the app.';
-- Neither column is in any update grant: squads have none, and profiles grant only display_name, city, city_id.

-- 2. Bucket --------------------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('squad-avatars', 'squad-avatars', false, 2097152, array['image/jpeg'])
on conflict (id) do nothing;

-- Whether a squad picture file is some squad's current picture (anyone signed in may see those).
create function public.is_current_squad_photo(path text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.squads s where s.photo_path = path);
$$;

-- Whether I'm the captain of the squad a folder name points at (null or a malformed name: no).
create function public.captains_squad_folder(folder text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select folder ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
         and public.is_squad_captain(folder::uuid);
$$;

revoke all on function public.is_current_squad_photo(text), public.captains_squad_folder(text) from public, anon;
grant execute on function public.is_current_squad_photo(text), public.captains_squad_folder(text) to authenticated;

create policy "squad-avatars: captain uploads to the squad's folder"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'squad-avatars' and public.captains_squad_folder((storage.foldername(name))[1]));
create policy "squad-avatars: captain deletes the squad's files"
  on storage.objects for delete to authenticated
  using (bucket_id = 'squad-avatars' and public.captains_squad_folder((storage.foldername(name))[1]));
create policy "squad-avatars: signed-in athletes read current pictures"
  on storage.objects for select to authenticated
  using (bucket_id = 'squad-avatars'
         and (public.is_current_squad_photo(name) or public.captains_squad_folder((storage.foldername(name))[1])));

-- 3. Functions -----------------------------------------------------------------------------------

-- Sets my squad's picture to a file in its folder, or removes it (null). Captain only. Returns the old
-- file's path so the phone can delete it. Errors (P0001): not_in_squad, not_captain, invalid_photo.
create function public.set_squad_photo(path text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := public.require_user_uid();
  squad uuid;
  old text;
begin
  select m.squad_id into squad from public.squad_members m where m.user_id = uid and m.left_at is null;
  if squad is null then
    raise exception 'not_in_squad' using errcode = 'P0001';
  end if;
  if not public.is_squad_captain(squad) then
    raise exception 'not_captain' using errcode = 'P0001';
  end if;
  if path is not null and not exists (
    select 1 from storage.objects o
    where o.bucket_id = 'squad-avatars' and o.name = path and (storage.foldername(o.name))[1] = squad::text
  ) then
    raise exception 'invalid_photo' using errcode = 'P0001';
  end if;
  select s.photo_path into old from public.squads s where s.id = squad;
  update public.squads set photo_path = path where id = squad;
  return old;
end;
$$;

-- Squad pictures by squad id, for squads I can already see (standings, follows, squad pages). Only maps ids
-- to paths; never reveals anything else.
create function public.squad_photos(ids uuid[])
returns table (squad_id uuid, photo_path text)
language sql
stable
security definer
set search_path = ''
as $$
  select s.id, s.photo_path from public.squads s
  where s.id = any ((coalesce(ids, '{}'::uuid[]))[1:100]) and s.photo_path is not null and (select auth.uid()) is not null;
$$;

-- Which of these athletes are certified. Only maps ids to a yes; anyone signed in may ask.
create function public.certified_athletes(ids uuid[])
returns table (user_id uuid)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id from public.profiles p
  where p.id = any ((coalesce(ids, '{}'::uuid[]))[1:100]) and p.certified_at is not null and (select auth.uid()) is not null;
$$;

-- Reports of squad pictures, for an operator to review (and clear with update squads set photo_path = null).
create table public.squad_photo_reports (
  id uuid primary key default gen_random_uuid(),
  squad_id uuid not null references public.squads (id) on delete cascade,
  photo_path text not null,
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  reason text check (char_length(reason) <= 500),
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  unique (photo_path, reporter_id)
);
comment on table public.squad_photo_reports is 'Reported squad pictures, for an operator to review.';

alter table public.squad_photo_reports enable row level security;
create policy "squad_photo_reports: reporter can read own"
  on public.squad_photo_reports for select to authenticated
  using (reporter_id = (select auth.uid()));
revoke all on public.squad_photo_reports from anon, authenticated;
grant select on public.squad_photo_reports to authenticated;

-- Report a squad's current picture (once per athlete per picture). Not my own squad's.
-- Errors (P0001): photo_not_found.
create function public.report_squad_photo(path text, reason text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := public.require_user_uid();
  target uuid;
begin
  select s.id into target from public.squads s where s.photo_path = path;
  if target is null or public.is_current_member(target, uid) then
    raise exception 'photo_not_found' using errcode = 'P0001';
  end if;
  insert into public.squad_photo_reports (squad_id, photo_path, reporter_id, reason)
  values (target, path, uid, left(nullif(btrim(coalesce(report_squad_photo.reason, '')), ''), 500))
  on conflict (photo_path, reporter_id) do nothing;
end;
$$;

revoke all on function public.set_squad_photo(text), public.squad_photos(uuid[]), public.certified_athletes(uuid[]),
  public.report_squad_photo(text, text)
from public, anon, authenticated;
grant execute on function public.set_squad_photo(text), public.squad_photos(uuid[]), public.certified_athletes(uuid[]),
  public.report_squad_photo(text, text)
to authenticated;
