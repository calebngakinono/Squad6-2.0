-- Push notifications (Caleb, 2026-12-01: sent from the database, no new service). Things that happen on the
-- server (a workout verified, a teammate's workout, a chat message, a challenge tier, a weekly-goal nudge)
-- put a row in notification_outbox, which checks the person's preferences, holds it until their quiet hours
-- end, and drops duplicates. Every minute pg_cron runs send_due_notifications(), which posts due rows to
-- Expo's push service (exp.host, which relays to Apple) with pg_net. Nothing is sent until an operator
-- switches push_config on for that environment (see docs/deployment.md), so local and test databases never
-- send. No secret is involved: Expo push tokens are addressed per device.
--
-- destructive-ok: deletes push tokens that Expo reports as no longer registered, and a device's own token
-- on sign-out (unregister_push_token). No data is dropped by this migration.

create extension if not exists pg_net with schema extensions;
create extension if not exists pg_cron;

-- 1. Devices ------------------------------------------------------------------------------------------

create table public.push_tokens (
  token text primary key check (token ~ '^ExponentPushToken\[[A-Za-z0-9_-]{10,200}\]$'),
  user_id uuid not null references public.profiles (id) on delete cascade,
  platform text not null check (platform in ('ios', 'android')),
  updated_at timestamptz not null default now()
);
create index push_tokens_user on public.push_tokens (user_id);
comment on table public.push_tokens is 'Expo push tokens, one per device install. Owner reads; written by functions.';

alter table public.push_tokens enable row level security;
create policy "push_tokens: owner reads own" on public.push_tokens for select to authenticated using (user_id = (select auth.uid()));
revoke all on public.push_tokens from anon, authenticated;
grant select on public.push_tokens to authenticated;

-- This device now belongs to me (a phone that changed accounts moves to the new one).
create function public.register_push_token(token text, platform text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := public.require_user_uid();
begin
  if register_push_token.token is null or register_push_token.token !~ '^ExponentPushToken\[[A-Za-z0-9_-]{10,200}\]$'
     or register_push_token.platform not in ('ios', 'android') then
    raise exception 'invalid_token' using errcode = 'P0001';
  end if;
  insert into public.push_tokens as t (token, user_id, platform) values (register_push_token.token, uid, register_push_token.platform)
  on conflict on constraint push_tokens_pkey do update set user_id = excluded.user_id, platform = excluded.platform, updated_at = now();
end;
$$;

create function public.unregister_push_token(token text)
returns void language sql security definer set search_path = '' as $$
  delete from public.push_tokens t where t.token = unregister_push_token.token and t.user_id = (select auth.uid());
$$;

-- 2. Switch and outbox ----------------------------------------------------------------------------------

create table public.push_config (
  id boolean primary key default true check (id),
  enabled boolean not null default false,
  expo_url text not null default 'https://exp.host/--/api/v2/push/send'
);
insert into public.push_config default values;
comment on table public.push_config is 'One row. enabled = true lets this environment send pushes. Operators only.';
alter table public.push_config enable row level security; -- no policies: clients can't read or change it
revoke all on public.push_config from anon, authenticated;

create table public.notification_outbox (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('scoring', 'goal_progress', 'squad_activity', 'squad_messages', 'challenges', 'reminders')),
  title text not null check (char_length(title) between 1 and 120),
  body text not null check (char_length(body) between 1 and 240),
  url text not null check (url ~ '^/'),
  -- Same key, same notification: never queued twice.
  dedupe_key text not null unique check (char_length(dedupe_key) <= 200),
  created_at timestamptz not null default now(),
  -- After quiet hours when it was queued during them.
  send_after timestamptz not null default now(),
  sent_at timestamptz,
  request_id bigint,
  attempts int not null default 0,
  error text
);
create index notification_outbox_due on public.notification_outbox (send_after) where sent_at is null;
create index notification_outbox_user on public.notification_outbox (user_id, created_at desc);
comment on table public.notification_outbox is 'Notifications to push, and what was pushed. Owner reads own; written by the server.';

alter table public.notification_outbox enable row level security;
create policy "notification_outbox: owner reads own" on public.notification_outbox for select to authenticated using (user_id = (select auth.uid()));
revoke all on public.notification_outbox from anon, authenticated;
grant select on public.notification_outbox to authenticated;

-- 3. Queuing -------------------------------------------------------------------------------------------

-- When a notification queued now may go out: now, or the end of the person's quiet hours.
create function public.notification_send_time(target uuid, at timestamptz default now())
returns timestamptz language plpgsql stable security definer set search_path = '' as $$
declare
  tz text := coalesce((select home_timezone from public.profile_private where user_id = target), 'UTC');
  qs time := coalesce((select quiet_start from public.notification_preferences where user_id = target), '21:30');
  qe time := coalesce((select quiet_end from public.notification_preferences where user_id = target), '07:30');
  local_ts timestamp := at at time zone tz;
  t time := local_ts::time;
begin
  if qs = qe then
    return at;
  end if;
  if qs < qe then
    if t >= qs and t < qe then return (local_ts::date + qe) at time zone tz; end if;
  else
    if t >= qs then return (local_ts::date + 1 + qe) at time zone tz; end if;
    if t < qe then return (local_ts::date + qe) at time zone tz; end if;
  end if;
  return at;
end;
$$;

-- Queues one notification if the person wants this kind, under a per-day cap, once per dedupe key.
create function public.enqueue_notification(target uuid, kind text, title text, body text, url text, dedupe_key text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  wants boolean;
  cap int := case kind when 'squad_activity' then 4 when 'squad_messages' then 12 when 'reminders' then 1 when 'goal_progress' then 1 else 20 end;
begin
  execute format('select coalesce((select %I from public.notification_preferences where user_id = $1), $2)', kind)
    into wants using target, kind <> 'reminders';
  if not wants then
    return false;
  end if;
  if (select count(*) from public.notification_outbox o
      where o.user_id = target and o.kind = enqueue_notification.kind and o.created_at > now() - interval '24 hours') >= cap then
    return false;
  end if;
  insert into public.notification_outbox (user_id, kind, title, body, url, dedupe_key, send_after)
  values (target, kind, left(title, 120), left(body, 240), url, dedupe_key, public.notification_send_time(target))
  on conflict on constraint notification_outbox_dedupe_key_key do nothing;
  return found;
end;
$$;

create function public.notification_activity_words(activity text)
returns text language sql immutable set search_path = '' as $$
  select case activity when 'run' then 'a run' when 'walk' then 'a walk' when 'hike' then 'a hike' when 'cycle' then 'a ride'
    when 'swim' then 'a swim' when 'strength' then 'a strength workout' when 'hiit' then 'a HIIT workout'
    when 'yoga' then 'a yoga session' when 'indoor_cardio' then 'a cardio session' else 'a workout' end;
$$;

-- 4. What notifies ----------------------------------------------------------------------------------------

-- A workout counted: tell its athlete, and (once per workout) their current squadmates.
create function public.notify_on_score()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  s public.workout_sessions;
  who text;
  squad_name text;
  m record;
begin
  if new.status <> 'accepted' or (tg_op = 'UPDATE' and old.status = 'accepted') or new.total <= 0 then
    return null;
  end if;
  select * into s from public.workout_sessions where id = new.session_id;
  if s.id is null or s.ended_at < now() - interval '2 days' then
    return null; -- old workouts rescored later don't make noise
  end if;
  perform public.enqueue_notification(s.user_id, 'scoring', 'Your workout is verified',
    format('You earned %s points for %s.', new.total, public.notification_activity_words(s.activity)),
    '/past-workout/' || s.id, 'scoring:' || s.id);
  if s.squad_id is not null then
    select coalesce(nullif(btrim(p.display_name), ''), 'A teammate') into who from public.profiles p where p.id = s.user_id;
    select q.name into squad_name from public.squads q where q.id = s.squad_id;
    for m in select sm.user_id from public.squad_members sm
             where sm.squad_id = s.squad_id and sm.left_at is null and sm.user_id <> s.user_id loop
      perform public.enqueue_notification(m.user_id, 'squad_activity', squad_name,
        format('%s just finished %s and earned %s points.', who, public.notification_activity_words(s.activity), new.total),
        '/squad', 'squad_activity:' || m.user_id || ':' || s.id);
    end loop;
  end if;
  return null;
end;
$$;

create trigger notify_on_score
  after insert or update of status on public.workout_scores
  for each row execute function public.notify_on_score();

-- A squad chat message: tell the other members, at most once per 10 minutes per chat (it says "messages").
create function public.notify_on_squad_message()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  who text;
  squad_name text;
  what text;
  m record;
begin
  select coalesce(nullif(btrim(p.display_name), ''), 'A teammate') into who from public.profiles p where p.id = new.user_id;
  select q.name into squad_name from public.squads q where q.id = new.squad_id;
  what := case new.kind
    when 'photo' then who || ' sent a photo.'
    when 'workout' then who || ' shared a workout.'
    else who || ': ' || left(regexp_replace(coalesce(new.body, ''), '\s+', ' ', 'g'), 100) end;
  for m in select sm.user_id from public.squad_members sm
           where sm.squad_id = new.squad_id and sm.left_at is null and sm.user_id <> new.user_id loop
    perform public.enqueue_notification(m.user_id, 'squad_messages', squad_name, what, '/chat',
      'chat:' || m.user_id || ':' || new.squad_id || ':' || floor(extract(epoch from new.created_at) / 600)::bigint);
  end loop;
  return null;
end;
$$;

create trigger notify_on_squad_message
  after insert on public.squad_messages
  for each row execute function public.notify_on_squad_message();

-- A challenge tier reached.
create function public.notify_on_award()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  p record;
begin
  select cp.user_id, c.title into p from public.challenge_participants cp join public.challenges c on c.id = cp.challenge_id
    where cp.id = new.participant_id;
  if p.user_id is null then
    return null;
  end if;
  perform public.enqueue_notification(p.user_id, 'challenges',
    format('You reached %s!', initcap(new.tier)), format('%s: +%s points this week.', p.title, new.tier_points),
    '/challenges', 'award:' || new.id);
  return null;
end;
$$;

create trigger notify_on_award
  after insert on public.challenge_awards
  for each row execute function public.notify_on_award();

-- Hourly: at 5 PM in each person's home time zone, late in the week, a nudge when one workout would reach
-- their weekly goal; and (only for people who turned reminders on) a reminder after three quiet days.
create function public.queue_scheduled_notifications(at timestamptz default now())
returns int language plpgsql security definer set search_path = '' as $$
declare
  r record;
  n int := 0;
begin
  for r in
    select pp.user_id, pp.weekly_commitment as goal, (at at time zone pp.home_timezone) as local_ts,
           date_trunc('week', (at at time zone pp.home_timezone))::date as week_start
    from public.profile_private pp
    where pp.home_timezone is not null
      and extract(hour from at at time zone pp.home_timezone) = 17
  loop
    -- Thursday to Saturday (ISO 4–6), one workout short of the goal.
    if r.goal is not null and extract(isodow from r.local_ts) between 4 and 6 and (
         select count(distinct w.local_date) from public.workout_sessions w
         where w.user_id = r.user_id and w.local_date >= r.week_start and w.state in ('submitted', 'accepted', 'needs_review')
       ) = r.goal - 1 then
      if public.enqueue_notification(r.user_id, 'goal_progress', 'One more for your weekly goal',
           format('One more workout reaches your goal of %s this week.', r.goal), '/', 'goal:' || r.user_id || ':' || r.week_start) then
        n := n + 1;
      end if;
    end if;
    -- Opt-in reminder: nothing in the last 3 days.
    if not exists (select 1 from public.workout_sessions w where w.user_id = r.user_id and w.started_at > at - interval '3 days') then
      if public.enqueue_notification(r.user_id, 'reminders', 'Ready for your next workout?',
           'Your squad is counting on you this week. Even 20 minutes counts.', '/', 'reminder:' || r.user_id || ':' || r.local_ts::date) then
        n := n + 1;
      end if;
    end if;
  end loop;
  return n;
end;
$$;

-- 5. Sending ------------------------------------------------------------------------------------------

-- One message for Expo's push API.
create function public.push_message(o public.notification_outbox, token text)
returns jsonb language sql immutable set search_path = '' as $$
  select jsonb_build_object('to', token, 'title', o.title, 'body', o.body, 'sound', 'default',
                            'channelId', 'workouts', 'data', jsonb_build_object('url', o.url, 'kind', o.kind, 'id', o.id));
$$;

-- Sends what is due (in batches of up to 100 messages), when this environment has push switched on.
-- Rows whose person has no device are closed with error 'no_device'.
create function public.send_due_notifications()
returns int language plpgsql security definer set search_path = '' as $$
declare
  cfg public.push_config := (select c from public.push_config c limit 1);
  batch jsonb;
  ids uuid[];
  req bigint;
  sent int := 0;
begin
  if cfg.enabled is not true then
    return 0;
  end if;
  update public.notification_outbox o set sent_at = now(), error = 'no_device'
    where o.sent_at is null and o.send_after <= now()
      and not exists (select 1 from public.push_tokens t where t.user_id = o.user_id);
  loop
    select coalesce(jsonb_agg(public.push_message(x.msg, x.token)), '[]'::jsonb), array_agg(distinct (x.msg).id)
      into batch, ids
      from (select o as msg, t.token from public.notification_outbox o join public.push_tokens t on t.user_id = o.user_id
            where o.sent_at is null and o.send_after <= now() and o.attempts < 3
            order by o.send_after limit 100) x;
    exit when jsonb_array_length(batch) = 0;
    select net.http_post(url := cfg.expo_url, body := batch,
                         headers := '{"Content-Type": "application/json", "Accept": "application/json"}'::jsonb) into req;
    update public.notification_outbox set sent_at = now(), request_id = req, attempts = attempts + 1 where id = any (ids);
    sent := sent + jsonb_array_length(batch);
    exit when sent >= 1000; -- the rest goes next minute
  end loop;
  return sent;
end;
$$;

-- Reads Expo's answers: a failed request is retried (up to 3 tries); devices Expo says are gone
-- (app deleted, notifications reset) lose their token.
create function public.process_push_responses()
returns int language plpgsql security definer set search_path = '' as $$
declare
  r record;
  n int := 0;
begin
  for r in
    select resp.id, resp.status_code, resp.content::jsonb as content
    from net._http_response resp
    where resp.id in (select distinct o.request_id from public.notification_outbox o where o.request_id is not null and o.error is null
                      and o.sent_at > now() - interval '6 hours')
  loop
    if r.status_code is distinct from 200 then
      update public.notification_outbox set sent_at = case when attempts < 3 then null else sent_at end, request_id = null,
             error = case when attempts >= 3 then 'http_' || coalesce(r.status_code::text, 'none') end
        where request_id = r.id;
    else
      delete from public.push_tokens t where t.token in (
        select x -> 'details' ->> 'expoPushToken' from jsonb_array_elements(coalesce(r.content -> 'data', '[]'::jsonb)) x
        where x ->> 'status' = 'error' and x -> 'details' ->> 'error' = 'DeviceNotRegistered');
      update public.notification_outbox set error = 'delivered_to_expo' where request_id = r.id and error is null;
    end if;
    n := n + 1;
  end loop;
  return n;
end;
$$;

revoke all on function public.register_push_token(text, text), public.unregister_push_token(text),
  public.notification_send_time(uuid, timestamptz), public.enqueue_notification(uuid, text, text, text, text, text),
  public.queue_scheduled_notifications(timestamptz), public.push_message(public.notification_outbox, text),
  public.send_due_notifications(), public.process_push_responses()
from public, anon, authenticated;
grant execute on function public.register_push_token(text, text), public.unregister_push_token(text) to authenticated;

-- 6. Schedules ---------------------------------------------------------------------------------------------

select cron.schedule('squadsix-send-notifications', '* * * * *', $$select public.process_push_responses(); select public.send_due_notifications();$$);
select cron.schedule('squadsix-scheduled-notifications', '0 * * * *', $$select public.queue_scheduled_notifications();$$);
