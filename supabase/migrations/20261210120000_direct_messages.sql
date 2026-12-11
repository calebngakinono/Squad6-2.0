-- destructive-ok: widens one check constraint (notification_outbox.kind) by dropping and re-adding it with
-- one more allowed value, and the DM functions blank a message's words when its sender deletes it. No
-- existing data is removed by this migration.
--
-- Direct messages (Caleb, 2026-12-10): two athletes who follow each other can message privately.
-- Text only at launch, like squad chat. Rules, all enforced here, not in the app:
--   * Opening a conversation and sending need a mutual follow (each follows the other) and no block
--     either way. If either unfollows, the conversation stays readable but nobody can send until they
--     follow each other again. A block hides the conversation from both.
--   * Only the two people in a conversation can read it. Every write goes through a function below,
--     so nobody can send as someone else or into a conversation they aren't in.
--   * The sender can delete a message (its words are removed); either person can report one.
--   * Deleting an account deletes that person's conversations and messages (on delete cascade).

-- 1. Tables -------------------------------------------------------------------------------------

create table public.dm_threads (
  id uuid primary key default gen_random_uuid(),
  -- The two people, smaller id first, so a pair has exactly one conversation.
  user_a uuid not null references public.profiles (id) on delete cascade,
  user_b uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  last_message_at timestamptz,
  check (user_a < user_b),
  unique (user_a, user_b)
);
create index dm_threads_user_b on public.dm_threads (user_b);
comment on table public.dm_threads is 'One private conversation between two athletes. Written only by the DM functions.';

create table public.dm_messages (
  id uuid primary key default gen_random_uuid(),
  thread_id uuid not null references public.dm_threads (id) on delete cascade,
  sender_id uuid not null references public.profiles (id) on delete cascade,
  -- Null once deleted.
  body text check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now(),
  deleted_at timestamptz,
  check (deleted_at is not null or body is not null)
);
create index dm_messages_thread_time on public.dm_messages (thread_id, created_at desc);
create index dm_messages_sender_time on public.dm_messages (sender_id, created_at desc);
comment on table public.dm_messages is 'Direct messages. The two people in the conversation read; written only by the DM functions.';

create table public.dm_reads (
  thread_id uuid not null references public.dm_threads (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  last_read_at timestamptz not null default now(),
  primary key (thread_id, user_id)
);

create table public.dm_reports (
  id uuid primary key default gen_random_uuid(),
  message_id uuid not null references public.dm_messages (id) on delete cascade,
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  reason text check (char_length(reason) <= 500),
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  unique (message_id, reporter_id)
);
comment on table public.dm_reports is 'Reported direct messages, for an operator to review in the SQL editor.';

-- 2. Access ---------------------------------------------------------------------------------------

-- Whether someone is one of the two people in a conversation, and neither has blocked the other.
create function public.dm_is_participant(target_thread uuid, target_user uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.dm_threads t
                 where t.id = target_thread and target_user in (t.user_a, t.user_b)
                   and not public.social_blocked(t.user_a, t.user_b));
$$;

-- Each follows the other, and neither has blocked the other.
create function public.dm_mutual(a uuid, b uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select a <> b
     and exists (select 1 from public.user_follows f where f.follower_id = a and f.followed_id = b)
     and exists (select 1 from public.user_follows f where f.follower_id = b and f.followed_id = a)
     and not public.social_blocked(a, b);
$$;

alter table public.dm_threads enable row level security;
alter table public.dm_messages enable row level security;
alter table public.dm_reads enable row level security;
alter table public.dm_reports enable row level security;

create policy "dm_threads: the two people can read"
  on public.dm_threads for select to authenticated
  using (public.dm_is_participant(id, (select auth.uid())));
create policy "dm_messages: the two people can read"
  on public.dm_messages for select to authenticated
  using (public.dm_is_participant(thread_id, (select auth.uid())));
create policy "dm_reads: owner can read"
  on public.dm_reads for select to authenticated
  using (user_id = (select auth.uid()));
create policy "dm_reports: reporter can read own"
  on public.dm_reports for select to authenticated
  using (reporter_id = (select auth.uid()));

revoke all on public.dm_threads, public.dm_messages, public.dm_reads, public.dm_reports from anon, authenticated;
grant select on public.dm_threads, public.dm_messages, public.dm_reads, public.dm_reports to authenticated;

-- 3. Writing ------------------------------------------------------------------------------------

-- Whether I can message this person now (the app shows "Message" on their profile only when true).
create function public.dm_can_message(target uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.dm_mutual(public.require_user_uid(), target);
$$;

-- My conversation with this person, started if needed. Errors (P0001): not_mutual.
create function public.open_dm(target uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := public.require_user_uid();
  a uuid := least(uid, target);
  b uuid := greatest(uid, target);
  thread uuid;
begin
  select t.id into thread from public.dm_threads t where t.user_a = a and t.user_b = b;
  if thread is not null and public.dm_is_participant(thread, uid) then
    return thread; -- an existing conversation opens even after an unfollow (read-only then)
  end if;
  if not public.dm_mutual(uid, target) then
    raise exception 'not_mutual' using errcode = 'P0001';
  end if;
  insert into public.dm_threads (user_a, user_b) values (a, b)
  on conflict (user_a, user_b) do update set user_a = excluded.user_a
  returning id into thread;
  return thread;
end;
$$;

-- Errors (P0001): thread_not_found, not_mutual, message_empty, message_too_long, slow_down.
create function public.send_dm(thread uuid, body text)
returns public.dm_messages
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := public.require_user_uid();
  t public.dm_threads;
  other uuid;
  clean text := btrim(coalesce(send_dm.body, ''));
  result public.dm_messages;
begin
  select * into t from public.dm_threads where id = send_dm.thread;
  if t.id is null or not public.dm_is_participant(t.id, uid) then
    raise exception 'thread_not_found' using errcode = 'P0001';
  end if;
  other := case when t.user_a = uid then t.user_b else t.user_a end;
  if not public.dm_mutual(uid, other) then
    raise exception 'not_mutual' using errcode = 'P0001';
  end if;
  if clean = '' then
    raise exception 'message_empty' using errcode = 'P0001';
  end if;
  if char_length(clean) > 2000 then
    raise exception 'message_too_long' using errcode = 'P0001';
  end if;
  -- Spam guard: at most 20 direct messages a minute per person.
  if (select count(*) from public.dm_messages m
      where m.sender_id = uid and m.created_at > now() - interval '1 minute') >= 20 then
    raise exception 'slow_down' using errcode = 'P0001';
  end if;
  insert into public.dm_messages (thread_id, sender_id, body) values (t.id, uid, clean)
  returning * into result;
  update public.dm_threads set last_message_at = result.created_at where id = t.id;
  -- Sending counts as having read everything before it.
  insert into public.dm_reads (thread_id, user_id, last_read_at) values (t.id, uid, result.created_at)
  on conflict (thread_id, user_id) do update set last_read_at = excluded.last_read_at;
  return result;
end;
$$;

-- The sender deletes their message: its words are removed, a placeholder stays.
-- Errors (P0001): message_not_found, not_allowed.
create function public.delete_dm(target uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := public.require_user_uid();
  msg public.dm_messages;
begin
  select * into msg from public.dm_messages where id = target;
  if msg.id is null or not public.dm_is_participant(msg.thread_id, uid) then
    raise exception 'message_not_found' using errcode = 'P0001';
  end if;
  if msg.sender_id <> uid then
    raise exception 'not_allowed' using errcode = 'P0001';
  end if;
  update public.dm_messages set body = null, deleted_at = coalesce(deleted_at, now()) where id = target;
end;
$$;

-- Report a message to the operators (once per person per message). Errors (P0001): message_not_found.
create function public.report_dm(target uuid, reason text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := public.require_user_uid();
  msg public.dm_messages;
begin
  select * into msg from public.dm_messages where id = target;
  if msg.id is null or not public.dm_is_participant(msg.thread_id, uid) or msg.sender_id = uid then
    raise exception 'message_not_found' using errcode = 'P0001';
  end if;
  insert into public.dm_reports (message_id, reporter_id, reason)
  values (target, uid, left(nullif(btrim(coalesce(report_dm.reason, '')), ''), 500))
  on conflict (message_id, reporter_id) do nothing;
end;
$$;

-- I have read this conversation up to now. Errors (P0001): thread_not_found.
create function public.mark_dm_read(thread uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := public.require_user_uid();
begin
  if not public.dm_is_participant(mark_dm_read.thread, uid) then
    raise exception 'thread_not_found' using errcode = 'P0001';
  end if;
  insert into public.dm_reads (thread_id, user_id, last_read_at) values (mark_dm_read.thread, uid, now())
  on conflict (thread_id, user_id) do update set last_read_at = now();
end;
$$;

-- My conversations, newest first: the other person, the last message, how many I haven't read, and
-- whether I can still send (we follow each other and nobody blocked). Read-only.
create function public.my_dm_inbox()
returns table (
  thread_id uuid,
  other_id uuid,
  other_name text,
  other_avatar text,
  last_body text,
  last_at timestamptz,
  last_from_me boolean,
  unread int,
  can_send boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  with me as (select public.require_user_uid() as uid),
  mine as (
    select t.id, case when t.user_a = me.uid then t.user_b else t.user_a end as other, me.uid
    from public.dm_threads t, me
    where me.uid in (t.user_a, t.user_b) and t.last_message_at is not null
      and not public.social_blocked(t.user_a, t.user_b)
  )
  select m.id, m.other, p.display_name, p.avatar_path,
         last.body, last.created_at, last.sender_id = m.uid,
         (select count(*)::int from public.dm_messages x
          left join public.dm_reads r on r.thread_id = m.id and r.user_id = m.uid
          where x.thread_id = m.id and x.sender_id <> m.uid and x.deleted_at is null
            and x.created_at > coalesce(r.last_read_at, '-infinity'::timestamptz)),
         public.dm_mutual(m.uid, m.other)
  from mine m
  join public.profiles p on p.id = m.other
  cross join lateral (select x.body, x.created_at, x.sender_id from public.dm_messages x
                      where x.thread_id = m.id order by x.created_at desc limit 1) last
  order by last.created_at desc
  limit 200;
$$;

-- Messages from others I haven't read, across all my conversations (for the badge). Read-only.
create function public.my_dm_unread()
returns int
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(sum(unread), 0)::int from public.my_dm_inbox();
$$;

-- One conversation's header: the other person and whether I can send. Errors (P0001): thread_not_found.
create function public.dm_thread_info(thread uuid)
returns table (other_id uuid, other_name text, other_avatar text, can_send boolean)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  uid uuid := public.require_user_uid();
  t public.dm_threads;
  other uuid;
begin
  select * into t from public.dm_threads where id = dm_thread_info.thread;
  if t.id is null or not public.dm_is_participant(t.id, uid) then
    raise exception 'thread_not_found' using errcode = 'P0001';
  end if;
  other := case when t.user_a = uid then t.user_b else t.user_a end;
  return query select p.id, p.display_name, p.avatar_path, public.dm_mutual(uid, other)
               from public.profiles p where p.id = other;
end;
$$;

-- Operators: reported direct messages not yet looked at (SQL editor).
create view public.dm_reports_awaiting_review with (security_invoker = true) as
  select r.id as report_id, r.created_at as reported_at, r.reason, m.id as message_id, m.thread_id,
         m.sender_id as author_id, m.body, m.deleted_at
  from public.dm_reports r
  join public.dm_messages m on m.id = r.message_id
  where r.resolved_at is null
  order by r.created_at;
revoke all on public.dm_reports_awaiting_review from anon, authenticated;

revoke all on function
  public.dm_is_participant(uuid, uuid), public.dm_mutual(uuid, uuid), public.dm_can_message(uuid), public.open_dm(uuid),
  public.send_dm(uuid, text), public.delete_dm(uuid), public.report_dm(uuid, text), public.mark_dm_read(uuid),
  public.my_dm_inbox(), public.my_dm_unread(), public.dm_thread_info(uuid)
from public, anon, authenticated;
-- dm_is_participant is used by the read policy, so signed-in users need to run it (it only answers yes or no).
grant execute on function
  public.dm_is_participant(uuid, uuid), public.dm_can_message(uuid), public.open_dm(uuid), public.send_dm(uuid, text),
  public.delete_dm(uuid), public.report_dm(uuid, text), public.mark_dm_read(uuid), public.my_dm_inbox(),
  public.my_dm_unread(), public.dm_thread_info(uuid)
to authenticated;

-- 4. Push -------------------------------------------------------------------------------------------
-- A new kind, with its own switch in Notifications settings (on by default).

alter table public.notification_preferences add column direct_messages boolean not null default true;
alter table public.notification_outbox drop constraint notification_outbox_kind_check;
alter table public.notification_outbox add constraint notification_outbox_kind_check
  check (kind in ('scoring', 'goal_progress', 'squad_activity', 'squad_messages', 'challenges', 'reminders', 'direct_messages'));

-- A direct message: tell the other person, at most once per 10 minutes per conversation.
create function public.notify_on_dm()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  t public.dm_threads;
  who text;
  other uuid;
begin
  select * into t from public.dm_threads where id = new.thread_id;
  other := case when t.user_a = new.sender_id then t.user_b else t.user_a end;
  select coalesce(nullif(btrim(p.display_name), ''), 'Someone you follow') into who from public.profiles p where p.id = new.sender_id;
  perform public.enqueue_notification(other, 'direct_messages', who,
    left(regexp_replace(coalesce(new.body, ''), '\s+', ' ', 'g'), 100), '/messages/' || new.thread_id,
    'dm:' || other || ':' || new.thread_id || ':' || floor(extract(epoch from new.created_at) / 600)::bigint);
  return null;
end;
$$;
revoke all on function public.notify_on_dm() from public, anon, authenticated;

create trigger notify_on_dm
  after insert on public.dm_messages
  for each row execute function public.notify_on_dm();

-- 5. Realtime ---------------------------------------------------------------------------------------
-- New and deleted messages are pushed to the two people (Realtime applies the read policy above).
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.dm_messages;
  end if;
end;
$$;
