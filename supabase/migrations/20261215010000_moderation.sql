-- Moderation (Caleb, 2026-12-15). This migration removes no existing data.
-- destructive-ok: the only deletes are inside moderator-only functions (likes on a removed post, lifting a
-- suspension, removing a filter word), each logged in moderation_actions. Applying it deletes nothing.
--
-- Everything an operator needs to act on reports without the SQL editor, used by the moderation page on the
-- website (/admin):
--   1. moderators: who may moderate. Added by hand in the SQL editor (see docs/deployment.md).
--   2. moderation_actions: an append-only log of every decision, with a copy of what was removed.
--   3. account_suspensions: a suspended account can still sign in and read, but can't post, comment, like,
--      message, start a squad or ask to join one.
--   4. blocked_terms: a word filter. Posts, comments, chat, direct messages, squad names and descriptions and
--      display names that contain a blocked word or phrase are refused (content_not_allowed). Checked by
--      triggers, so no app version can skip it. Matching ignores case and common swaps (0 for o, @ for a ...)
--      and only matches whole words, so "class" never matches "ass".
--   5. A push to every moderator when something is reported (once per reported item).
--   6. mod_* functions: what the moderation page reads and does. Each checks the caller is a moderator first,
--      and every change is logged.
-- Moderators can also read and delete reported pictures in storage (policies at the end).

-- 1. Who moderates ------------------------------------------------------------------------------------

create table public.moderators (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  added_at timestamptz not null default now()
);
comment on table public.moderators is 'People who may use the moderation page. Added by operators in the SQL editor only.';
alter table public.moderators enable row level security;
-- No policies: nobody reads or writes this table through the API; is_moderator() answers for the caller.
revoke all on public.moderators from anon, authenticated;

create function public.is_moderator()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.moderators m where m.user_id = auth.uid());
$$;

create function public.require_moderator()
returns uuid language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null or not public.is_moderator() then
    raise exception 'not_moderator' using errcode = '42501';
  end if;
  return auth.uid();
end;
$$;

-- 2. The log ------------------------------------------------------------------------------------------

create table public.moderation_actions (
  id uuid primary key default gen_random_uuid(),
  moderator_id uuid references public.profiles (id) on delete set null,
  action text not null check (char_length(action) between 1 and 40),
  target_kind text not null check (char_length(target_kind) between 1 and 40),
  target_id text not null check (char_length(target_id) between 1 and 200),
  note text check (char_length(note) <= 500),
  -- What it was before the change (removed text, the old name ...), so a decision can be checked later.
  snapshot jsonb,
  created_at timestamptz not null default now()
);
comment on table public.moderation_actions is 'Every moderation decision, append-only. Read through mod_log().';
create index moderation_actions_created on public.moderation_actions (created_at desc);
alter table public.moderation_actions enable row level security;
revoke all on public.moderation_actions from anon, authenticated;

create function public.mod_record(action text, target_kind text, target_id text, note text, snapshot jsonb)
returns void language sql security definer set search_path = '' as $$
  insert into public.moderation_actions (moderator_id, action, target_kind, target_id, note, snapshot)
  values (auth.uid(), action, target_kind, target_id, left(nullif(btrim(coalesce(note, '')), ''), 500), snapshot);
$$;
revoke all on function public.mod_record(text, text, text, text, jsonb) from public, anon, authenticated;

-- 3. Suspensions --------------------------------------------------------------------------------------

create table public.account_suspensions (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  reason text check (char_length(reason) <= 500),
  suspended_at timestamptz not null default now(),
  suspended_by uuid references public.profiles (id) on delete set null
);
comment on table public.account_suspensions is 'Suspended accounts: they can read but not post, comment, like or message. Set through mod_set_suspended().';
alter table public.account_suspensions enable row level security;
create policy "account_suspensions: own row" on public.account_suspensions for select to authenticated
  using (user_id = (select auth.uid()));
revoke all on public.account_suspensions from anon, authenticated;
grant select on public.account_suspensions to authenticated;

-- 4. Word filter --------------------------------------------------------------------------------------

create table public.blocked_terms (
  term text primary key check (term ~ '^[a-z]+( [a-z]+)*$' and char_length(term) <= 60),
  added_at timestamptz not null default now()
);
comment on table public.blocked_terms is 'Words and phrases refused in anything people write. Managed on the moderation page.';
alter table public.blocked_terms enable row level security;
revoke all on public.blocked_terms from anon, authenticated;

-- Lower case, common character swaps undone (0 o, 1 i, 3 e, 4 a, $ s, @ a, 5 s, 7 t), everything that isn't a letter turned into one space, padded
-- with spaces so a term can be matched as whole words: ' term '.
create function public.moderation_normalize(t text)
returns text language sql immutable set search_path = '' as $$
  select ' ' || btrim(regexp_replace(translate(lower(coalesce(t, '')), '0134$@57', 'oieasast'), '[^a-z]+', ' ', 'g')) || ' ';
$$;

create function public.contains_blocked_term(t text)
returns boolean language sql stable security definer set search_path = '' as $$
  select t is not null and exists (
    select 1 from public.blocked_terms b where position(' ' || b.term || ' ' in public.moderation_normalize(t)) > 0);
$$;
revoke all on function public.contains_blocked_term(text) from public, anon;
grant execute on function public.contains_blocked_term(text) to authenticated;

-- A starting list of slurs and self-harm taunts. Moderators add and remove terms on the moderation page.
insert into public.blocked_terms (term) values
  ('nigger'), ('niggers'), ('nigga'), ('niggas'), ('sandnigger'), ('chink'), ('chinks'), ('gook'), ('gooks'),
  ('spic'), ('spics'), ('wetback'), ('wetbacks'), ('beaner'), ('beaners'), ('kike'), ('kikes'), ('paki'),
  ('pakis'), ('raghead'), ('ragheads'), ('towelhead'), ('towelheads'), ('faggot'), ('faggots'), ('fag'),
  ('fags'), ('tranny'), ('trannies'), ('retard'), ('retards'),
  ('kys'), ('kill yourself'), ('kill urself'), ('go kill yourself'), ('hang yourself')
on conflict do nothing;

-- One trigger for every table people write in. Arguments: the author column, then the text columns.
-- Inserts by a suspended author are refused; new or changed text with a blocked term is refused.
create function public.moderation_guard()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  row_json jsonb := to_jsonb(new);
  author uuid := nullif(row_json ->> tg_argv[0], '')::uuid;
  i int;
begin
  if tg_op = 'INSERT' and author is not null and exists (select 1 from public.account_suspensions s where s.user_id = author) then
    raise exception 'account_suspended' using errcode = 'P0001';
  end if;
  for i in 1 .. tg_nargs - 1 loop
    if (tg_op = 'INSERT' or (to_jsonb(old) ->> tg_argv[i]) is distinct from (row_json ->> tg_argv[i]))
       and public.contains_blocked_term(row_json ->> tg_argv[i]) then
      raise exception 'content_not_allowed' using errcode = 'P0001';
    end if;
  end loop;
  return new;
end;
$$;

create trigger moderation_guard before insert or update on public.social_posts
  for each row execute function public.moderation_guard('author_id', 'body');
create trigger moderation_guard before insert or update on public.social_comments
  for each row execute function public.moderation_guard('author_id', 'body');
create trigger moderation_guard before insert or update on public.squad_messages
  for each row execute function public.moderation_guard('user_id', 'body');
create trigger moderation_guard before insert or update on public.dm_messages
  for each row execute function public.moderation_guard('sender_id', 'body');
create trigger moderation_guard before insert or update on public.squads
  for each row execute function public.moderation_guard('created_by', 'name', 'description');
create trigger moderation_guard before update on public.profiles
  for each row execute function public.moderation_guard('id', 'display_name');
create trigger moderation_guard before insert on public.social_likes
  for each row execute function public.moderation_guard('user_id');
create trigger moderation_guard before insert on public.squad_join_requests
  for each row execute function public.moderation_guard('user_id');

-- 5. Tell moderators about reports --------------------------------------------------------------------

alter table public.notification_preferences add column moderation boolean not null default true;
alter table public.notification_outbox drop constraint notification_outbox_kind_check;
alter table public.notification_outbox add constraint notification_outbox_kind_check
  check (kind in ('scoring', 'goal_progress', 'squad_activity', 'squad_messages', 'challenges', 'reminders',
                  'direct_messages', 'moderation'));

-- Arguments: what was reported (words for the push), then the columns that identify the reported item (the
-- first one set is used), so three reports of one item make one push.
create function public.notify_moderators_on_report()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  m record;
  row_json jsonb := to_jsonb(new);
  item text;
  i int;
begin
  for i in 1 .. tg_nargs - 1 loop
    item := coalesce(item, row_json ->> tg_argv[i]);
  end loop;
  for m in select user_id from public.moderators loop
    perform public.enqueue_notification(m.user_id, 'moderation', 'New report',
      'Someone reported ' || tg_argv[0] || '. Open the moderation page to review it.', '/',
      'mod:' || tg_table_name || ':' || item);
  end loop;
  return new;
end;
$$;

create trigger notify_moderators after insert on public.social_reports
  for each row execute function public.notify_moderators_on_report('a Social post or comment', 'post_id', 'comment_id');
create trigger notify_moderators after insert on public.squad_message_reports
  for each row execute function public.notify_moderators_on_report('a squad chat message', 'message_id');
create trigger notify_moderators after insert on public.dm_reports
  for each row execute function public.notify_moderators_on_report('a direct message', 'message_id');
create trigger notify_moderators after insert on public.profile_photo_reports
  for each row execute function public.notify_moderators_on_report('a profile picture', 'photo_path');
create trigger notify_moderators after insert on public.squad_photo_reports
  for each row execute function public.notify_moderators_on_report('a squad picture', 'photo_path');

-- 6. What the moderation page reads ------------------------------------------------------------------

create function public.mod_overview()
returns table (social int, chat int, dm int, profile_photos int, squad_photos int, workouts int, suspended int, moderator_name text)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.require_moderator();
  return query select
    (select count(distinct coalesce(r.post_id, r.comment_id))::int from public.social_reports r where r.reviewed_at is null),
    (select count(distinct r.message_id)::int from public.squad_message_reports r where r.resolved_at is null),
    (select count(distinct r.message_id)::int from public.dm_reports r where r.resolved_at is null),
    (select count(distinct r.photo_path)::int from public.profile_photo_reports r where r.resolved_at is null),
    (select count(distinct r.photo_path)::int from public.squad_photo_reports r where r.resolved_at is null),
    (select count(*)::int from public.workout_scores ws where ws.status = 'needs_review'),
    (select count(*)::int from public.account_suspensions),
    (select p.display_name from public.profiles p where p.id = auth.uid());
end;
$$;

-- Every reported item still open, one row each, most reported first.
--   kind: social_post, social_comment, chat, dm, profile_photo, squad_photo
create function public.mod_reports()
returns table (
  kind text, target_id uuid, author_id uuid, author_name text, content text, context text,
  media_bucket text, media_path text, report_count int, reasons text[], first_reported timestamptz,
  last_reported timestamptz, hidden boolean, removed boolean
)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.require_moderator();
  return query
  select * from (
    select 'social_post'::text, p.id, p.author_id, a.display_name,
           coalesce(p.body, p.card ->> 'title', p.kind), 'Social post (' || p.visibility || ')',
           case when coalesce(p.poster_path, p.media_path) is null then null else 'social-media' end,
           coalesce(p.poster_path, p.media_path),
           count(*)::int, array_remove(array_agg(r.reason), null), min(r.created_at), max(r.created_at),
           p.hidden_at is not null, p.deleted_at is not null
      from public.social_reports r join public.social_posts p on p.id = r.post_id
      left join public.profiles a on a.id = p.author_id
      where r.reviewed_at is null group by p.id, a.display_name
    union all
    select 'social_comment', c.id, c.author_id, a.display_name, c.body,
           'Comment on: ' || left(coalesce(p.body, p.kind), 120), null, null,
           count(*)::int, array_remove(array_agg(r.reason), null), min(r.created_at), max(r.created_at),
           c.hidden_at is not null, c.deleted_at is not null
      from public.social_reports r join public.social_comments c on c.id = r.comment_id
      join public.social_posts p on p.id = c.post_id left join public.profiles a on a.id = c.author_id
      where r.reviewed_at is null group by c.id, p.body, p.kind, a.display_name
    union all
    select 'chat', m.id, m.user_id, a.display_name, coalesce(m.body, m.workout ->> 'title', '(shared workout)'),
           'Squad chat: ' || s.name, null, null,
           count(*)::int, array_remove(array_agg(r.reason), null), min(r.created_at), max(r.created_at),
           false, m.deleted_at is not null
      from public.squad_message_reports r join public.squad_messages m on m.id = r.message_id
      join public.squads s on s.id = m.squad_id left join public.profiles a on a.id = m.user_id
      where r.resolved_at is null group by m.id, s.name, a.display_name
    union all
    select 'dm', m.id, m.sender_id, a.display_name, coalesce(m.body, '(deleted)'), 'Direct message', null, null,
           count(*)::int, array_remove(array_agg(r.reason), null), min(r.created_at), max(r.created_at),
           false, m.deleted_at is not null
      from public.dm_reports r join public.dm_messages m on m.id = r.message_id
      left join public.profiles a on a.id = m.sender_id
      where r.resolved_at is null group by m.id, a.display_name
    union all
    select 'profile_photo', r.user_id, r.user_id, a.display_name, null::text,
           case when a.avatar_path = r.photo_path then 'Current profile picture' else 'Old profile picture (already changed)' end,
           'avatars', r.photo_path,
           count(*)::int, array_remove(array_agg(r.reason), null), min(r.created_at), max(r.created_at),
           false, a.avatar_path is distinct from r.photo_path
      from public.profile_photo_reports r left join public.profiles a on a.id = r.user_id
      where r.resolved_at is null group by r.user_id, r.photo_path, a.display_name, a.avatar_path
    union all
    select 'squad_photo', r.squad_id, s.created_by, s.name, null::text,
           case when s.photo_path = r.photo_path then 'Current squad picture' else 'Old squad picture (already changed)' end,
           'squad-avatars', r.photo_path,
           count(*)::int, array_remove(array_agg(r.reason), null), min(r.created_at), max(r.created_at),
           false, s.photo_path is distinct from r.photo_path
      from public.squad_photo_reports r join public.squads s on s.id = r.squad_id
      where r.resolved_at is null group by r.squad_id, r.photo_path, s.name, s.created_by, s.photo_path
  ) x order by 9 desc, 12 desc;
end;
$$;

-- Accounts by name or email (empty: the newest 50).
create function public.mod_search_accounts(q text default null)
returns table (
  id uuid, display_name text, email text, city text, squad text, created_at timestamptz,
  certified boolean, suspended boolean, suspension_reason text, reports_against int, posts int
)
language plpgsql stable security definer set search_path = '' as $$
declare
  needle text := nullif(btrim(coalesce(q, '')), '');
begin
  perform public.require_moderator();
  return query
  select p.id, p.display_name, u.email::text, public.city_label(p.city_id),
         (select s.name from public.squad_members sm join public.squads s on s.id = sm.squad_id
            where sm.user_id = p.id and sm.left_at is null limit 1),
         p.created_at, p.certified_at is not null, su.user_id is not null, su.reason,
         ((select count(*) from public.social_reports r join public.social_posts sp on sp.id = r.post_id where sp.author_id = p.id)
          + (select count(*) from public.social_reports r join public.social_comments sc on sc.id = r.comment_id where sc.author_id = p.id)
          + (select count(*) from public.squad_message_reports r join public.squad_messages m on m.id = r.message_id where m.user_id = p.id)
          + (select count(*) from public.dm_reports r join public.dm_messages m on m.id = r.message_id where m.sender_id = p.id)
          + (select count(*) from public.profile_photo_reports r where r.user_id = p.id))::int,
         (select count(*)::int from public.social_posts sp where sp.author_id = p.id and sp.deleted_at is null)
  from public.profiles p
  left join auth.users u on u.id = p.id
  left join public.account_suspensions su on su.user_id = p.id
  where needle is null or p.display_name ilike '%' || needle || '%' or u.email ilike '%' || needle || '%'
     or p.id::text = needle
  order by p.created_at desc
  limit 50;
end;
$$;

create function public.mod_workouts()
returns table (session_id uuid, local_date date, athlete text, activity text, active_minutes numeric,
               flagged_because text, gps_km numeric, gps_km_thrown_out numeric, gps_coverage numeric,
               steps numeric, health_app_source text, flagged_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.require_moderator();
  return query select w.session_id, w.local_date, w.athlete, w.activity::text, w.active_minutes::numeric,
    w.flagged_because, w.gps_km::numeric, w.gps_km_thrown_out::numeric, w.gps_coverage::numeric, w.steps::numeric,
    w.health_app_source, w.flagged_at
    from public.workouts_awaiting_review w;
end;
$$;

create function public.mod_blocked_terms()
returns table (term text, added_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.require_moderator();
  return query select b.term, b.added_at from public.blocked_terms b order by b.term;
end;
$$;

create function public.mod_log(max_rows int default 100)
returns table (created_at timestamptz, moderator text, action text, target_kind text, target_id text, note text, snapshot jsonb)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.require_moderator();
  return query select a.created_at, p.display_name, a.action, a.target_kind, a.target_id, a.note, a.snapshot
    from public.moderation_actions a left join public.profiles p on p.id = a.moderator_id
    order by a.created_at desc limit least(greatest(coalesce(max_rows, 100), 1), 500);
end;
$$;

-- 7. What the moderation page does -------------------------------------------------------------------

-- Close the reports on an item without removing it. A Social post or comment hidden by three reports is
-- shown again.
create function public.mod_dismiss_reports(kind text, target uuid, note text default null)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform public.require_moderator();
  case kind
    when 'social_post' then
      update public.social_posts set hidden_at = null where id = target;
      update public.social_reports set reviewed_at = now() where post_id = target and reviewed_at is null;
    when 'social_comment' then
      update public.social_comments set hidden_at = null where id = target;
      update public.social_reports set reviewed_at = now() where comment_id = target and reviewed_at is null;
    when 'chat' then
      update public.squad_message_reports set resolved_at = now() where message_id = target and resolved_at is null;
    when 'dm' then
      update public.dm_reports set resolved_at = now() where message_id = target and resolved_at is null;
    when 'profile_photo' then
      update public.profile_photo_reports set resolved_at = now() where user_id = target and resolved_at is null;
    when 'squad_photo' then
      update public.squad_photo_reports set resolved_at = now() where squad_id = target and resolved_at is null;
    else
      raise exception 'unknown_kind' using errcode = 'P0001';
  end case;
  perform public.mod_record('dismiss_reports', kind, target::text, note, null);
end;
$$;

-- Remove a reported item for everyone (its author included) and close its reports. Returns the storage files
-- that belonged to it ({bucket, path}), for the page to delete.
create function public.mod_remove_content(kind text, target uuid, note text default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  p public.social_posts;
  c public.social_comments;
  m public.squad_messages;
  d public.dm_messages;
  old_path text;
  files jsonb := '[]'::jsonb;
begin
  perform public.require_moderator();
  case kind
    when 'social_post' then
      select * into p from public.social_posts where id = target;
      if p.id is null then raise exception 'not_found' using errcode = 'P0001'; end if;
      update public.social_posts
        set deleted_at = coalesce(deleted_at, now()), body = null, media_path = null, poster_path = null, card = null,
            workout_session_id = null, award_id = null
        where id = target;
      delete from public.social_likes where post_id = target;
      update public.social_reports set reviewed_at = now() where post_id = target and reviewed_at is null;
      select coalesce(jsonb_agg(jsonb_build_object('bucket', 'social-media', 'path', f)), '[]') into files
        from unnest(array_remove(array[p.media_path, p.poster_path], null)) f;
      perform public.mod_record('remove', kind, target::text, note,
        jsonb_build_object('author_id', p.author_id, 'kind', p.kind, 'body', p.body, 'media_path', p.media_path, 'card', p.card));
    when 'social_comment' then
      select * into c from public.social_comments where id = target;
      if c.id is null then raise exception 'not_found' using errcode = 'P0001'; end if;
      if c.deleted_at is null then
        update public.social_comments set deleted_at = now(), body = '[deleted]' where id = target;
        update public.social_posts set comment_count = greatest(comment_count - 1, 0) where id = c.post_id;
      end if;
      update public.social_reports set reviewed_at = now() where comment_id = target and reviewed_at is null;
      perform public.mod_record('remove', kind, target::text, note, jsonb_build_object('author_id', c.author_id, 'body', c.body));
    when 'chat' then
      select * into m from public.squad_messages where id = target;
      if m.id is null then raise exception 'not_found' using errcode = 'P0001'; end if;
      update public.squad_messages sm set body = null, workout = case when sm.kind = 'workout' then '{}'::jsonb end,
        workout_session_id = null, deleted_at = coalesce(sm.deleted_at, now()) where sm.id = target;
      update public.squad_message_reports set resolved_at = now() where message_id = target and resolved_at is null;
      perform public.mod_record('remove', kind, target::text, note, jsonb_build_object('author_id', m.user_id, 'body', m.body));
    when 'dm' then
      select * into d from public.dm_messages where id = target;
      if d.id is null then raise exception 'not_found' using errcode = 'P0001'; end if;
      update public.dm_messages set body = null, deleted_at = coalesce(deleted_at, now()) where id = target;
      update public.dm_reports set resolved_at = now() where message_id = target and resolved_at is null;
      perform public.mod_record('remove', kind, target::text, note, jsonb_build_object('author_id', d.sender_id, 'body', d.body));
    when 'profile_photo' then
      select avatar_path into old_path from public.profiles where id = target;
      update public.profiles set avatar_path = null where id = target;
      update public.profile_photo_reports set resolved_at = now() where user_id = target and resolved_at is null;
      select coalesce(jsonb_agg(distinct jsonb_build_object('bucket', 'avatars', 'path', f)), '[]') into files
        from (select r.photo_path f from public.profile_photo_reports r where r.user_id = target
              union select old_path where old_path is not null) x;
      perform public.mod_record('remove', kind, target::text, note, jsonb_build_object('avatar_path', old_path));
    when 'squad_photo' then
      select photo_path into old_path from public.squads where id = target;
      update public.squads set photo_path = null where id = target;
      update public.squad_photo_reports set resolved_at = now() where squad_id = target and resolved_at is null;
      select coalesce(jsonb_agg(distinct jsonb_build_object('bucket', 'squad-avatars', 'path', f)), '[]') into files
        from (select r.photo_path f from public.squad_photo_reports r where r.squad_id = target
              union select old_path where old_path is not null) x;
      perform public.mod_record('remove', kind, target::text, note, jsonb_build_object('photo_path', old_path));
    else
      raise exception 'unknown_kind' using errcode = 'P0001';
  end case;
  return files;
end;
$$;

create function public.mod_set_suspended(target uuid, suspended boolean, reason text default null)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform public.require_moderator();
  if not exists (select 1 from public.profiles where id = target) then
    raise exception 'not_found' using errcode = 'P0001';
  end if;
  if target = auth.uid() then
    raise exception 'cannot_suspend_self' using errcode = 'P0001';
  end if;
  if suspended then
    insert into public.account_suspensions (user_id, reason, suspended_by)
    values (target, left(nullif(btrim(coalesce(reason, '')), ''), 500), auth.uid())
    on conflict (user_id) do update set reason = excluded.reason, suspended_at = now(), suspended_by = excluded.suspended_by;
  else
    delete from public.account_suspensions where user_id = target;
  end if;
  perform public.mod_record(case when suspended then 'suspend' else 'unsuspend' end, 'account', target::text, reason, null);
end;
$$;

create function public.mod_set_certified(target uuid, certified boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform public.require_moderator();
  update public.profiles set certified_at = case when certified then coalesce(certified_at, now()) end where id = target;
  if not found then
    raise exception 'not_found' using errcode = 'P0001';
  end if;
  perform public.mod_record(case when certified then 'certify' else 'uncertify' end, 'account', target::text, null, null);
end;
$$;

-- Replace an offensive display name or squad name.
create function public.mod_rename(kind text, target uuid, new_name text, note text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare
  old_name text;
  name_in text := btrim(coalesce(new_name, ''));
begin
  perform public.require_moderator();
  if kind = 'account' then
    if char_length(name_in) not between 1 and 80 then raise exception 'invalid_name' using errcode = 'P0001'; end if;
    select display_name into old_name from public.profiles where id = target;
    update public.profiles set display_name = name_in where id = target;
  elsif kind = 'squad' then
    if char_length(name_in) not between 2 and 40 then raise exception 'invalid_name' using errcode = 'P0001'; end if;
    select name into old_name from public.squads where id = target;
    update public.squads set name = name_in where id = target;
  else
    raise exception 'unknown_kind' using errcode = 'P0001';
  end if;
  if not found then
    raise exception 'not_found' using errcode = 'P0001';
  end if;
  perform public.mod_record('rename', kind, target::text, note, jsonb_build_object('old_name', old_name, 'new_name', name_in));
end;
$$;

-- Accept or reject a workout that scoring flagged for review (the same rules as review_workout).
create function public.mod_review_workout(target uuid, decision text, reason text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  who text;
begin
  perform public.require_moderator();
  if decision not in ('accepted', 'rejected') then
    raise exception 'invalid_decision' using errcode = 'P0001';
  end if;
  if char_length(btrim(coalesce(reason, ''))) = 0 then
    raise exception 'reason_required' using errcode = 'P0001';
  end if;
  select coalesce(p.display_name, 'moderator') into who from public.profiles p where p.id = auth.uid();
  perform public.review_workout(target, decision, reason, who);
  perform public.mod_record('review_workout_' || decision, 'workout', target::text, reason, null);
end;
$$;

create function public.mod_add_blocked_term(term text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  t text := btrim(public.moderation_normalize(term));
begin
  perform public.require_moderator();
  if t = '' then raise exception 'invalid_term' using errcode = 'P0001'; end if;
  insert into public.blocked_terms (term) values (t) on conflict do nothing;
  perform public.mod_record('add_blocked_term', 'word_filter', t, null, null);
end;
$$;

create function public.mod_remove_blocked_term(term text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform public.require_moderator();
  delete from public.blocked_terms b where b.term = mod_remove_blocked_term.term;
  perform public.mod_record('remove_blocked_term', 'word_filter', term, null, null);
end;
$$;

-- 8. Who may call what --------------------------------------------------------------------------------

revoke all on function
  public.is_moderator(), public.require_moderator(), public.moderation_guard(), public.notify_moderators_on_report(),
  public.mod_overview(), public.mod_reports(), public.mod_search_accounts(text), public.mod_workouts(),
  public.mod_blocked_terms(), public.mod_log(int), public.mod_dismiss_reports(text, uuid, text),
  public.mod_remove_content(text, uuid, text), public.mod_set_suspended(uuid, boolean, text),
  public.mod_set_certified(uuid, boolean), public.mod_rename(text, uuid, text, text),
  public.mod_review_workout(uuid, text, text), public.mod_add_blocked_term(text), public.mod_remove_blocked_term(text)
from public, anon;
grant execute on function
  public.is_moderator(), public.mod_overview(), public.mod_reports(), public.mod_search_accounts(text),
  public.mod_workouts(), public.mod_blocked_terms(), public.mod_log(int), public.mod_dismiss_reports(text, uuid, text),
  public.mod_remove_content(text, uuid, text), public.mod_set_suspended(uuid, boolean, text),
  public.mod_set_certified(uuid, boolean), public.mod_rename(text, uuid, text, text),
  public.mod_review_workout(uuid, text, text), public.mod_add_blocked_term(text), public.mod_remove_blocked_term(text)
to authenticated;
revoke all on function public.require_moderator(), public.moderation_guard(), public.notify_moderators_on_report()
  from authenticated;

-- 9. Moderators see and delete reported pictures ------------------------------------------------------

create policy "moderators read reported media" on storage.objects for select to authenticated
  using (bucket_id in ('social-media', 'avatars', 'squad-avatars') and public.is_moderator());
create policy "moderators delete removed media" on storage.objects for delete to authenticated
  using (bucket_id in ('social-media', 'avatars', 'squad-avatars') and public.is_moderator());
