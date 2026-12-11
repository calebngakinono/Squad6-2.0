begin;
select plan(30);

-- A and B follow each other. C follows A, but A doesn't follow C back. D is a stranger.
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a9', 'a9@example.com'),
  ('00000000-0000-0000-0000-0000000000b9', 'b9@example.com'),
  ('00000000-0000-0000-0000-0000000000c9', 'c9@example.com'),
  ('00000000-0000-0000-0000-0000000000d9', 'd9@example.com');
insert into public.user_follows (follower_id, followed_id) values
  ('00000000-0000-0000-0000-0000000000a9', '00000000-0000-0000-0000-0000000000b9'),
  ('00000000-0000-0000-0000-0000000000b9', '00000000-0000-0000-0000-0000000000a9'),
  ('00000000-0000-0000-0000-0000000000c9', '00000000-0000-0000-0000-0000000000a9');

create function pg_temp.as_user(u text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', u)::text, true);
$$;
create temp table ids (k text primary key, id uuid);
grant all on ids to authenticated;

set local role authenticated;

-- Who can message whom
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a9');
select is(public.dm_can_message('00000000-0000-0000-0000-0000000000b9'), true, 'mutual followers can message');
select is(public.dm_can_message('00000000-0000-0000-0000-0000000000c9'), false, 'a one-way follow is not enough');
select is(public.dm_can_message('00000000-0000-0000-0000-0000000000a9'), false, 'nobody messages themselves');
select throws_ok($$select public.open_dm('00000000-0000-0000-0000-0000000000c9')$$, 'P0001', 'not_mutual', 'opening needs a mutual follow');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000c9');
select throws_ok($$select public.open_dm('00000000-0000-0000-0000-0000000000a9')$$, 'P0001', 'not_mutual', 'also from the side that follows');

-- A opens a conversation with B and sends
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a9');
insert into ids select 'thread', public.open_dm('00000000-0000-0000-0000-0000000000b9');
select is(public.open_dm('00000000-0000-0000-0000-0000000000b9'), (select id from ids where k = 'thread'), 'one conversation per pair');
insert into ids select 'hello', id from public.send_dm((select id from ids where k = 'thread'), '  Run at 6?  ');
select is((select body from public.dm_messages where id = (select id from ids where k = 'hello')), 'Run at 6?', 'a message is sent; spaces trimmed');
select throws_ok($$select public.send_dm((select id from ids where k = 'thread'), '   ')$$, 'P0001', 'message_empty', 'empty messages are refused');
select throws_ok($$select public.send_dm((select id from ids where k = 'thread'), repeat('x', 2001))$$, 'P0001', 'message_too_long', 'at most 2,000 characters');
select throws_ok($$insert into public.dm_messages (thread_id, sender_id, body) values ((select id from ids where k = 'thread'), '00000000-0000-0000-0000-0000000000a9', 'x')$$,
  '42501', null, 'nobody writes to the messages table directly');
select throws_ok($$insert into public.dm_threads (user_a, user_b) values ('00000000-0000-0000-0000-0000000000a9', '00000000-0000-0000-0000-0000000000d9')$$,
  '42501', null, 'nor starts a conversation directly');
select is(public.my_dm_unread(), 0, 'my own message is not unread for me');

-- B reads and replies
select pg_temp.as_user('00000000-0000-0000-0000-0000000000b9');
select is((select count(*)::int from public.dm_messages), 1, 'the other person reads it');
select is(public.my_dm_unread(), 1, 'one unread for B');
select is((select other_id::text from public.my_dm_inbox()), '00000000-0000-0000-0000-0000000000a9', 'the inbox shows who it is with');
select is((select can_send from public.my_dm_inbox()), true, 'and that B can reply');
select public.mark_dm_read((select id from ids where k = 'thread'));
select is(public.my_dm_unread(), 0, 'reading clears it');
insert into ids select 'reply', id from public.send_dm((select id from ids where k = 'thread'), 'In.');

-- Outsiders see nothing and can't send in
select pg_temp.as_user('00000000-0000-0000-0000-0000000000d9');
select is((select count(*)::int from public.dm_messages), 0, 'outsiders read no messages');
select is((select count(*)::int from public.dm_threads), 0, 'or conversations');
select throws_ok($$select public.send_dm((select id from ids where k = 'thread'), 'hi')$$, 'P0001', 'thread_not_found', 'and cannot send into one');
select throws_ok($$select public.mark_dm_read((select id from ids where k = 'thread'))$$, 'P0001', 'thread_not_found', 'or mark it read');

-- Deleting and reporting
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a9');
select throws_ok($$select public.delete_dm((select id from ids where k = 'reply'))$$, 'P0001', 'not_allowed', 'only the sender deletes a message');
select public.report_dm((select id from ids where k = 'reply'), 'test');
select public.report_dm((select id from ids where k = 'reply'), 'again');
select is((select count(*)::int from public.dm_reports), 1, 'a report is kept once per person');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000b9');
select public.delete_dm((select id from ids where k = 'reply'));
select is((select body is null and deleted_at is not null from public.dm_messages where id = (select id from ids where k = 'reply')), true, 'the sender deletes theirs; the words are gone');

-- Unfollowing stops sending but keeps the conversation readable
reset role;
delete from public.user_follows where follower_id = '00000000-0000-0000-0000-0000000000b9' and followed_id = '00000000-0000-0000-0000-0000000000a9';
set local role authenticated;
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a9');
select throws_ok($$select public.send_dm((select id from ids where k = 'thread'), 'still there?')$$, 'P0001', 'not_mutual', 'after an unfollow nobody can send');
select is((select count(*)::int from public.dm_messages), 2, 'but the conversation is still readable');
select is((select can_send from public.my_dm_inbox()), false, 'and the inbox says replying is off');

-- A block hides the conversation from both
reset role;
insert into public.user_follows (follower_id, followed_id) values ('00000000-0000-0000-0000-0000000000b9', '00000000-0000-0000-0000-0000000000a9');
insert into public.user_blocks (blocker_id, blocked_id) values ('00000000-0000-0000-0000-0000000000b9', '00000000-0000-0000-0000-0000000000a9');
set local role authenticated;
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a9');
select is((select count(*)::int from public.dm_messages), 0, 'a block hides the messages');
select is((select count(*)::int from public.my_dm_inbox()), 0, 'and the conversation');
select throws_ok($$select public.send_dm((select id from ids where k = 'thread'), 'hello?')$$, 'P0001', 'thread_not_found', 'and nobody can send');

select * from finish();
rollback;
