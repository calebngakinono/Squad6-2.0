begin;
select plan(24);

-- Squad: A (captain) and B. C has no squad.
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000009a1', 'pa@example.com'),
  ('00000000-0000-0000-0000-0000000009b1', 'pb@example.com'),
  ('00000000-0000-0000-0000-0000000009c1', 'pc@example.com');
update public.profiles set display_name = 'Marcus' where id = '00000000-0000-0000-0000-0000000009a1';
update public.profile_private set home_timezone = 'UTC', weekly_commitment = 3
  where user_id::text like '00000000-0000-0000-0000-0000000009%';
insert into public.squads (id, name, city_id, created_by) values
  ('6f000000-0000-0000-0000-000000000001', 'Push Squad', 5506956, '00000000-0000-0000-0000-0000000009a1');
insert into public.squad_members (squad_id, user_id, role, joined_at) values
  ('6f000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-0000000009a1', 'captain', now() - interval '10 days'),
  ('6f000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-0000000009b1', 'member', now() - interval '10 days');
-- Quiet hours off for A and B, so sending times are now.
insert into public.notification_preferences (user_id, quiet_start, quiet_end) values
  ('00000000-0000-0000-0000-0000000009a1', '00:00', '00:00'), ('00000000-0000-0000-0000-0000000009b1', '00:00', '00:00');

create function pg_temp.outbox(u text, k text) returns int language sql as $$
  select count(*)::int from public.notification_outbox where user_id = ('00000000-0000-0000-0000-0000000009' || u || '1')::uuid and kind = k;
$$;
create function pg_temp.as_user(c text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-0000000009' || c || '1', 'role', 'authenticated')::text, true);
$$;
grant execute on all functions in schema pg_temp to authenticated;

-- Queuing rules -----------------------------------------------------------------------------------------
select ok(public.enqueue_notification('00000000-0000-0000-0000-0000000009a1', 'scoring', 'T', 'B', '/', 'k1'), 'a wanted notification is queued');
select ok(not public.enqueue_notification('00000000-0000-0000-0000-0000000009a1', 'scoring', 'T', 'B', '/', 'k1'), 'the same key is never queued twice');
update public.notification_preferences set scoring = false where user_id = '00000000-0000-0000-0000-0000000009a1';
select ok(not public.enqueue_notification('00000000-0000-0000-0000-0000000009a1', 'scoring', 'T', 'B', '/', 'k2'), 'a kind turned off is not queued');
select ok(not public.enqueue_notification('00000000-0000-0000-0000-0000000009c1', 'reminders', 'T', 'B', '/', 'k3'), 'reminders are off unless chosen');
select is(public.notification_send_time('00000000-0000-0000-0000-0000000009c1', '2026-12-01 23:00+00'), '2026-12-02 07:30+00'::timestamptz,
  'during quiet hours (default 21:30 to 07:30) it waits until they end');
select is(public.notification_send_time('00000000-0000-0000-0000-0000000009c1', '2026-12-01 12:00+00'), '2026-12-01 12:00+00'::timestamptz,
  'outside them it goes now');
select ok((select bool_and(public.enqueue_notification('00000000-0000-0000-0000-0000000009b1', 'squad_activity', 'T', 'B', '/', 'cap' || g))
           from generate_series(1, 4) g), 'squad activity: up to 4 a day');
select ok(not public.enqueue_notification('00000000-0000-0000-0000-0000000009b1', 'squad_activity', 'T', 'B', '/', 'cap5'), 'but not a fifth');
delete from public.notification_outbox;

-- Chat -----------------------------------------------------------------------------------------------
set local role authenticated;
select pg_temp.as_user('a');
select public.send_squad_message('Thursday 6am?');
select public.send_squad_message('Who''s in?');
reset role;
select is(pg_temp.outbox('b', 'squad_messages'), 1, 'squadmates hear about chat, bundled (two messages, one notification)');
select is(pg_temp.outbox('a', 'squad_messages'), 0, 'never the sender');
select is((select body from public.notification_outbox where kind = 'squad_messages'), 'Marcus: Thursday 6am?', 'it says who and what');
update public.notification_preferences set squad_messages = false where user_id = '00000000-0000-0000-0000-0000000009b1';
delete from public.notification_outbox;
update public.squad_messages set created_at = created_at - interval '1 hour';
set local role authenticated;
select pg_temp.as_user('a');
select public.send_squad_message('Later message');
reset role;
select is(pg_temp.outbox('b', 'squad_messages'), 0, 'not when they turned chat notifications off');

-- A workout verified ---------------------------------------------------------------------------------
update public.notification_preferences set scoring = true where user_id = '00000000-0000-0000-0000-0000000009a1';
insert into public.workout_sessions (id, user_id, client_session_id, activity, state, started_at, ended_at, active_seconds, home_timezone, local_date, squad_id)
values ('7f000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-0000000009a1', gen_random_uuid(), 'run', 'submitted',
        now() - interval '40 minutes', now() - interval '5 minutes', 2100, 'UTC', current_date, '6f000000-0000-0000-0000-000000000001');
insert into public.workout_scores (session_id, rule_version, status, categories, base, verification, performance, factor, total, detail)
values ('7f000000-0000-0000-0000-000000000001', 'v1', 'accepted', '{location}', 170, 15, 19, 1, 204, '{}');
select is((select title || ' / ' || body from public.notification_outbox where kind = 'scoring'),
  'Your workout is verified / You earned 204 points for a run.', 'the athlete hears their workout is verified');
select is((select body || ' ' || url from public.notification_outbox where kind = 'squad_activity'),
  'Marcus just finished a run and earned 204 points. /squad', 'their squadmates hear about it');
update public.workout_scores set detail = '{"x": 1}' where session_id = '7f000000-0000-0000-0000-000000000001';
select is((select count(*)::int from public.notification_outbox where kind in ('scoring', 'squad_activity')), 2, 'a rescore doesn''t notify again');

-- Sending is off by default --------------------------------------------------------------------------
insert into public.push_tokens (token, user_id, platform) values ('ExponentPushToken[abcdefghijklmnop]', '00000000-0000-0000-0000-0000000009a1', 'ios');
select is(public.send_due_notifications(), 0, 'nothing is sent until push is switched on for the environment');
select is((public.push_message((select o from public.notification_outbox o where kind = 'scoring'), 'ExponentPushToken[abcdefghijklmnop]')) -> 'data' ->> 'url',
  '/past-workout/7f000000-0000-0000-0000-000000000001', 'a push opens the workout it is about');

-- Switched on: due rows go out in one request (pg_net only sends after commit; this test rolls back).
update public.push_config set enabled = true;
select is(public.send_due_notifications(), 1, 'with push on, a due notification is sent to each of the person''s devices');
select ok((select sent_at is not null and request_id is not null from public.notification_outbox where kind = 'scoring'), 'and marked sent');
-- Expo answers that the device is gone: its token is removed.
insert into net._http_response (id, status_code, content)
select request_id, 200, '{"data":[{"status":"error","details":{"error":"DeviceNotRegistered","expoPushToken":"ExponentPushToken[abcdefghijklmnop]"}}]}'
from public.notification_outbox where kind = 'scoring';
select public.process_push_responses();
select is((select count(*)::int from public.push_tokens where user_id = '00000000-0000-0000-0000-0000000009a1'), 0,
  'a device Expo says is gone loses its token');
-- A request Expo refused (an outage) is tried again.
insert into public.push_tokens (token, user_id, platform) values ('ExponentPushToken[retryretryretry12]', '00000000-0000-0000-0000-0000000009a1', 'ios');
select public.enqueue_notification('00000000-0000-0000-0000-0000000009a1', 'scoring', 'T', 'B', '/', 'retry-1');
select public.send_due_notifications();
insert into net._http_response (id, status_code, content) select request_id, 503, '{}' from public.notification_outbox where dedupe_key = 'retry-1';
select public.process_push_responses();
select is((select (sent_at is null)::text || '/' || attempts from public.notification_outbox where dedupe_key = 'retry-1'), 'true/1',
  'a failed request is queued again (up to 3 tries)');
update public.push_config set enabled = false;

-- Weekly goal nudge: Thursday 5 PM, two of three days done.
insert into public.workout_sessions (user_id, client_session_id, activity, state, started_at, ended_at, active_seconds, home_timezone, local_date)
select '00000000-0000-0000-0000-0000000009c1', gen_random_uuid(), 'walk', 'submitted', d + time '07:00', d + time '07:40', 2400, 'UTC', d
from (values (date '2026-11-30'), (date '2026-12-01')) v (d);
select public.queue_scheduled_notifications('2026-12-03 17:05+00');
select is(pg_temp.outbox('c', 'goal_progress'), 1, 'one workout short late in the week: a nudge');

-- Devices --------------------------------------------------------------------------------------------
set local role authenticated;
select pg_temp.as_user('b');
select public.register_push_token('ExponentPushToken[bbbbbbbbbbbbbbbb]', 'ios');
select is((select count(*)::int from public.push_tokens), 1, 'I see only my own devices');
select throws_ok($$select public.register_push_token('not-a-token', 'ios')$$, 'P0001', 'invalid_token', 'only real Expo tokens are accepted');

select * from finish();
rollback;
