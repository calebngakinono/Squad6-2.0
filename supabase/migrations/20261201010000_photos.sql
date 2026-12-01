-- destructive-ok: the only DELETE is inside delete_squad_message (recreated unchanged apart from clearing the
-- photo), which clears a message's reactions when a member deletes it. This migration removes no existing data.
-- Profile pictures and photos in squad chat (Caleb, 2026-12-01).
--
-- Profile pictures: every signed-in user can see them (Standings, squads, chat), and anyone can report
-- one. Chat photos: only current members of the squad, like the rest of its chat, with an optional caption.
--
-- Files live in two private Storage buckets. A file is readable only while something points at it: a
-- profile's current picture, or a chat message that hasn't been deleted. Replacing or removing a picture,
-- deleting a message, leaving a squad or deleting the account ends access at once, even for someone who
-- kept the file's path. The phone re-encodes every photo and strips its metadata (GPS location included)
-- before upload; the server accepts only JPEG.
--
-- Every write goes through a function, so nobody can set someone else's picture or post into another
-- squad. This migration removes no existing data.

-- 1. Columns ------------------------------------------------------------------------------------

alter table public.profiles add column avatar_path text check (char_length(avatar_path) <= 200);
comment on column public.profiles.avatar_path is 'Current profile picture in the avatars bucket. Set only through set_my_avatar.';
create index profiles_avatar_path on public.profiles (avatar_path) where avatar_path is not null;
-- Not in the column grants: clients change it only through set_my_avatar (which checks the file).

alter table public.squad_messages
  add column photo_path text check (char_length(photo_path) <= 300),
  add column photo_width int check (photo_width between 1 and 10000),
  add column photo_height int check (photo_height between 1 and 10000);
create index squad_messages_photo_path on public.squad_messages (photo_path) where photo_path is not null;

alter table public.squad_messages drop constraint squad_messages_kind_check;
alter table public.squad_messages add constraint squad_messages_kind_check check (kind in ('text', 'workout', 'photo'));
-- A photo needs no words; a live photo message needs its file and size.
alter table public.squad_messages drop constraint squad_messages_check1;
alter table public.squad_messages add constraint squad_messages_body_present
  check (deleted_at is not null or kind in ('workout', 'photo') or body is not null);
alter table public.squad_messages add constraint squad_messages_photo_present
  check (kind <> 'photo' or deleted_at is not null or (photo_path is not null and photo_width is not null and photo_height is not null));

-- 2. Buckets --------------------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', false, 2097152, array['image/jpeg']),
       ('squad-photos', 'squad-photos', false, 5242880, array['image/jpeg'])
on conflict (id) do nothing;

-- My current squad, or null (unlike chat_my_squad, never raises: used inside storage policies).
create function public.my_current_squad()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select m.squad_id from public.squad_members m where m.user_id = (select auth.uid()) and m.left_at is null;
$$;

-- Whether a profile picture file is someone's current picture (anyone signed in may see those).
create function public.is_current_avatar(path text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.profiles p where p.avatar_path = path);
$$;

-- Whether a chat photo file belongs to a live message in a squad I'm in now.
create function public.can_see_squad_photo(path text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.squad_messages m
                 where m.photo_path = path and m.deleted_at is null
                   and public.is_current_member(m.squad_id, (select auth.uid())));
$$;

revoke all on function public.my_current_squad(), public.is_current_avatar(text), public.can_see_squad_photo(text)
  from public, anon;
grant execute on function public.my_current_squad(), public.is_current_avatar(text), public.can_see_squad_photo(text)
  to authenticated;

-- Profile pictures: avatars/<my user id>/<random>.jpg. I upload and delete in my own folder; anyone
-- signed in reads a file while it is someone's current picture, and I can always read my own.
create policy "avatars: owner uploads to own folder"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "avatars: owner deletes own files"
  on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "avatars: signed-in users read current pictures"
  on storage.objects for select to authenticated
  using (bucket_id = 'avatars'
         and ((storage.foldername(name))[1] = (select auth.uid())::text or public.is_current_avatar(name)));

-- Chat photos: squad-photos/<my user id>/<my squad id>/<random>.jpg. My folder first, so all my photos
-- can be found and deleted with my account. I upload only into my current squad's folder.
create policy "squad-photos: members upload into own folder for their squad"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'squad-photos'
              and (storage.foldername(name))[1] = (select auth.uid())::text
              and (storage.foldername(name))[2] = (select public.my_current_squad())::text);
create policy "squad-photos: owner deletes own files"
  on storage.objects for delete to authenticated
  using (bucket_id = 'squad-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "squad-photos: current members read live photos"
  on storage.objects for select to authenticated
  using (bucket_id = 'squad-photos'
         and ((storage.foldername(name))[1] = (select auth.uid())::text or public.can_see_squad_photo(name)));

-- 3. Profile pictures -------------------------------------------------------------------------------

-- Sets my profile picture to a file I uploaded to my own folder, or removes it (null). Returns the old
-- file's path so the phone can delete it. Errors (P0001): invalid_photo.
create function public.set_my_avatar(path text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := public.require_user_uid();
  old text;
begin
  if path is not null and not exists (
    select 1 from storage.objects o
    where o.bucket_id = 'avatars' and o.name = path and (storage.foldername(o.name))[1] = uid::text
  ) then
    raise exception 'invalid_photo' using errcode = 'P0001';
  end if;
  select p.avatar_path into old from public.profiles p where p.id = uid;
  update public.profiles set avatar_path = path where id = uid;
  return old;
end;
$$;

-- Profile pictures for people I can already see (squad, chat, activity). Anyone signed in may see a
-- picture, so this only maps ids to paths; it never reveals anything else about a person.
create function public.profile_avatars(ids uuid[])
returns table (user_id uuid, avatar_path text)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, p.avatar_path from public.profiles p
  where p.id = any ((coalesce(ids, '{}'::uuid[]))[1:100]) and p.avatar_path is not null and (select auth.uid()) is not null;
$$;

create table public.profile_photo_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  photo_path text not null,
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  reason text check (char_length(reason) <= 500),
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  unique (photo_path, reporter_id)
);
comment on table public.profile_photo_reports is 'Reported profile pictures, for an operator to review (and clear with update profiles set avatar_path = null).';

alter table public.profile_photo_reports enable row level security;
create policy "profile_photo_reports: reporter can read own"
  on public.profile_photo_reports for select to authenticated
  using (reporter_id = (select auth.uid()));
revoke all on public.profile_photo_reports from anon, authenticated;
grant select on public.profile_photo_reports to authenticated;

-- Report someone's current profile picture (once per person per picture). Errors (P0001): photo_not_found.
create function public.report_profile_photo(path text, reason text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := public.require_user_uid();
  owner_id uuid;
begin
  select p.id into owner_id from public.profiles p where p.avatar_path = path;
  if owner_id is null or owner_id = uid then
    raise exception 'photo_not_found' using errcode = 'P0001';
  end if;
  insert into public.profile_photo_reports (user_id, photo_path, reporter_id, reason)
  values (owner_id, path, uid, left(nullif(btrim(coalesce(report_profile_photo.reason, '')), ''), 500))
  on conflict (photo_path, reporter_id) do nothing;
end;
$$;

create view public.photo_reports_awaiting_review with (security_invoker = true) as
  select r.id as report_id, r.created_at as reported_at, r.reason, r.user_id, r.photo_path,
         (p.avatar_path = r.photo_path) as still_current
  from public.profile_photo_reports r
  join public.profiles p on p.id = r.user_id
  where r.resolved_at is null
  order by r.created_at;
revoke all on public.photo_reports_awaiting_review from anon, authenticated;

-- 4. Chat photos ----------------------------------------------------------------------------------

-- Send a photo I uploaded to my folder for my current squad, with an optional caption. The size is the
-- photo's own, for laying it out before it loads.
-- Errors (P0001): not_in_squad, invalid_photo, message_too_long, slow_down.
create function public.send_squad_photo(path text, width int, height int, body text default null)
returns public.squad_messages
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := public.require_user_uid();
  squad uuid := public.chat_my_squad();
  clean text := nullif(btrim(coalesce(send_squad_photo.body, '')), '');
  result public.squad_messages;
begin
  if path is null or width is null or height is null or width not between 1 and 10000 or height not between 1 and 10000
     or not exists (select 1 from storage.objects o
                    where o.bucket_id = 'squad-photos' and o.name = path
                      and (storage.foldername(o.name))[1] = uid::text and (storage.foldername(o.name))[2] = squad::text)
     or exists (select 1 from public.squad_messages m where m.photo_path = path) then
    raise exception 'invalid_photo' using errcode = 'P0001';
  end if;
  if char_length(clean) > 2000 then
    raise exception 'message_too_long' using errcode = 'P0001';
  end if;
  perform public.chat_rate_limit(uid);
  insert into public.squad_messages (squad_id, user_id, kind, body, photo_path, photo_width, photo_height)
  values (squad, uid, 'photo', clean, path, width, height)
  returning * into result;
  return result;
end;
$$;

-- Deleting a message now also lets go of its photo (the file stops being readable at once; the sender's
-- phone then deletes it). Same rules as before: the sender, or the squad's captain.
create or replace function public.delete_squad_message(target uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := public.require_user_uid();
  msg public.squad_messages;
begin
  select * into msg from public.squad_messages where id = target;
  if msg.id is null or not public.is_current_member(msg.squad_id, uid) then
    raise exception 'message_not_found' using errcode = 'P0001';
  end if;
  if msg.user_id <> uid and not exists (select 1 from public.squad_members m
      where m.squad_id = msg.squad_id and m.user_id = uid and m.left_at is null and m.role = 'captain') then
    raise exception 'not_allowed' using errcode = 'P0001';
  end if;
  update public.squad_messages
    set body = null, workout = case when kind = 'workout' then '{}'::jsonb end, workout_session_id = null,
        photo_path = null, photo_width = null, photo_height = null,
        deleted_at = coalesce(deleted_at, now()), deleted_by = coalesce(deleted_by, uid)
    where id = target;
  delete from public.squad_message_reactions where message_id = target;
end;
$$;

revoke all on function public.set_my_avatar(text), public.profile_avatars(uuid[]), public.report_profile_photo(text, text),
  public.send_squad_photo(text, int, int, text)
from public, anon, authenticated;
grant execute on function public.set_my_avatar(text), public.profile_avatars(uuid[]), public.report_profile_photo(text, text),
  public.send_squad_photo(text, int, int, text)
to authenticated;

-- 5. Pictures on the People board --------------------------------------------------------------------
-- Same rows and ranks as before, plus each person's picture. The return type changes, so the function
-- is recreated (it holds no data).

drop function public.athlete_standings(int, text, int);
create function public.athlete_standings(season int, scope text default 'world', max_rows int default 50)
returns table (rank bigint, display_name text, city text, points bigint, is_me boolean, avatar_path text)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  uid uuid := public.require_user_uid();
  place record;
  top int := least(greatest(coalesce(max_rows, 50), 1), 100);
begin
  if scope is null or scope not in ('city', 'country', 'world') then
    raise exception 'invalid_scope' using errcode = 'P0001';
  end if;
  select c.id as city_id, c.country_code into place from public.cities c
    where c.id = public.athlete_city_for(uid, athlete_standings.season);
  if scope <> 'world' and place.city_id is null then
    return;
  end if;

  return query
  with totals as (
    select l.user_id, sum(l.points)::bigint as points
    from public.points_ledger l
    where l.season = athlete_standings.season
    group by l.user_id
  ),
  people as (
    -- Hidden people are left out for everyone else; I always see my own row.
    select p.id, p.display_name, p.avatar_path, public.athlete_city_for(p.id, athlete_standings.season) as city_id,
           coalesce(t.points, 0) as points, coalesce(pp.hide_from_rankings, false) as hidden
    from public.profiles p
    left join public.profile_private pp on pp.user_id = p.id
    left join totals t on t.user_id = p.id
    where (coalesce(t.points, 0) > 0 and not coalesce(pp.hide_from_rankings, false)) or p.id = uid
  ),
  in_area as (
    select a.id, a.display_name, a.avatar_path, public.city_label(a.city_id) as city, a.points, a.hidden
    from people a
    left join public.cities c on c.id = a.city_id
    where scope = 'world'
       or (scope = 'city' and a.city_id = place.city_id)
       or (scope = 'country' and c.country_code = place.country_code)
  ),
  ranked as (
    -- Only visible athletes with points hold a rank, so a hidden person never shifts anyone's place.
    select case when a.points > 0 and not a.hidden then rank() over (partition by a.points > 0 and not a.hidden order by a.points desc) end as r, a.*
    from in_area a
  )
  select r.r, r.display_name, r.city, r.points, r.id = uid, r.avatar_path
  from ranked r
  where r.r <= top or r.id = uid
  order by r.r nulls last, r.display_name
  limit top + 1;
end;
$$;
revoke all on function public.athlete_standings(int, text, int) from public, anon;
grant execute on function public.athlete_standings(int, text, int) to authenticated;
