begin;
select plan(25);

-- Who hears about a request to join (supabase/migrations/*_join_request_notifications.sql).
-- u1 captains a squad and u2 is in it. The others ask to join.
insert into auth.users (id, email)
select ('00000000-0000-0000-0000-0000000008' || n || '1')::uuid, 'jn' || n || '@example.com' from generate_series(1, 9) n;

create function pg_temp.uid(n int) returns uuid language sql immutable as $$
  select ('00000000-0000-0000-0000-0000000008' || n || '1')::uuid;
$$;
create function pg_temp.act_as(n int) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', pg_temp.uid(n), 'role', 'authenticated')::text, true);
$$;
create function pg_temp.rings(n int) returns int language sql security definer as $$
  select count(*)::int from public.notification_outbox where user_id = pg_temp.uid(n) and kind = 'join_requests';
$$;
create temp table ctx (k text primary key, v text);
create function pg_temp.get(key text) returns text language sql as $$ select v from ctx where k = key $$;

update public.profiles set display_name = 'Sam' where id = pg_temp.uid(3);
update public.profiles set display_name = null where id = pg_temp.uid(4);
insert into public.squads (id, name, city_id, created_by) values ('6f000000-0000-0000-0000-000000000081', 'Dawn Patrol', 5506956, pg_temp.uid(1));
insert into public.squad_members (squad_id, user_id, role) values
  ('6f000000-0000-0000-0000-000000000081', pg_temp.uid(1), 'captain'), ('6f000000-0000-0000-0000-000000000081', pg_temp.uid(2), 'member');
insert into public.squad_invite_codes (squad_id, code) values ('6f000000-0000-0000-0000-000000000081', 'DAWNPTRL');

-- Somebody asks -----------------------------------------------------------------------------------------
select pg_temp.act_as(3);
insert into ctx select 'sam', public.request_to_join('DAWNPTRL', 'I run three times a week.')::text;
select results_eq(
  $$ select title, body, url from public.notification_outbox where user_id = pg_temp.uid(1) and kind = 'join_requests' $$,
  $$ values ('Dawn Patrol', 'Sam would like to join your squad.', '/squad') $$,
  'the captain hears who would like to join, without what they wrote');
select is(pg_temp.rings(2), 0, 'the other members hear nothing');
select is(pg_temp.rings(3), 0, 'and neither does whoever asked');

select public.request_to_join('DAWNPTRL', 'And I bring coffee.');
select is(pg_temp.rings(1), 1, 'asking again while waiting is quiet');

-- Taken back --------------------------------------------------------------------------------------------
select public.cancel_join_request(pg_temp.get('sam')::uuid);
select is(pg_temp.rings(1), 0, 'a request that was taken back before it was sent never rings');
update ctx set v = public.request_to_join('DAWNPTRL')::text where k = 'sam';
select is(pg_temp.rings(1), 1, 'asking anew does');
update public.notification_outbox set sent_at = now() where user_id = pg_temp.uid(1) and kind = 'join_requests';
select public.cancel_join_request(pg_temp.get('sam')::uuid);
select is(pg_temp.rings(1), 1, 'what was sent stays on record');
update ctx set v = public.request_to_join('DAWNPTRL')::text where k = 'sam';
select is(pg_temp.rings(1), 1, 'one person rings once a day, however often they ask');

-- The captain decides -----------------------------------------------------------------------------------
select pg_temp.act_as(1);
select public.decide_join_request(pg_temp.get('sam')::uuid, true);
select results_eq(
  $$ select title, body, url from public.notification_outbox where user_id = pg_temp.uid(3) and kind = 'join_requests' $$,
  $$ values ('Dawn Patrol', 'You’re in. Say hello to your squad.', '/squad') $$,
  'whoever is let in hears about it');
select is(pg_temp.rings(1), 1, 'and the captain hears nothing more');

select pg_temp.act_as(4);
insert into ctx select 'nameless', public.request_to_join('DAWNPTRL')::text;
select is((select body from public.notification_outbox where user_id = pg_temp.uid(1) and kind = 'join_requests' and sent_at is null),
  'Someone would like to join your squad.', 'somebody without a name is someone');
select pg_temp.act_as(1);
select public.decide_join_request(pg_temp.get('nameless')::uuid, false);
select is(pg_temp.rings(4), 0, 'nobody is told about a no');
select is((select count(*)::int from public.notification_outbox where user_id = pg_temp.uid(1) and kind = 'join_requests' and sent_at is null), 0,
  'a request that is decided already doesn''t ring later');

-- Another squad's request that ends because they are in one now -----------------------------------------
insert into public.squads (id, name, city_id, created_by) values ('6f000000-0000-0000-0000-000000000082', 'Night Owls', 5506956, pg_temp.uid(9));
insert into public.squad_members (squad_id, user_id, role) values ('6f000000-0000-0000-0000-000000000082', pg_temp.uid(9), 'captain');
insert into public.squad_invite_codes (squad_id, code) values ('6f000000-0000-0000-0000-000000000082', 'NGHTWLSS');
select pg_temp.act_as(5);
select public.request_to_join('NGHTWLSS');
insert into ctx select 'both', public.request_to_join('DAWNPTRL')::text;
select is(pg_temp.rings(9), 1, 'the other captain hears about it, too');
select pg_temp.act_as(1);
select public.decide_join_request(pg_temp.get('both')::uuid, true);
select is(pg_temp.rings(9), 0, 'until the person is in another squad');
select is(pg_temp.rings(5), 1, 'and they hear only from the squad they are in');

-- An account that is deleted while quiet hours hold the notification back ---------------------------------
select pg_temp.act_as(8);
select public.request_to_join('NGHTWLSS');
delete from auth.users where id = pg_temp.uid(8);
select is(pg_temp.rings(9), 0, 'a deleted account doesn''t ring');

-- Choices -----------------------------------------------------------------------------------------------
select ok((select column_default from information_schema.columns where table_name = 'notification_preferences' and column_name = 'join_requests') = 'true',
  'on unless somebody turns it off');
insert into public.user_blocks (blocker_id, blocked_id) values (pg_temp.uid(1), pg_temp.uid(6));
select pg_temp.act_as(6);
select public.request_to_join('DAWNPTRL');
select is((select count(*)::int from public.notification_outbox where user_id = pg_temp.uid(1) and kind = 'join_requests' and sent_at is null), 0,
  'somebody the captain has blocked doesn''t ring');

grant execute on all functions in schema pg_temp to authenticated;
select pg_temp.act_as(1);
set local role authenticated;
select lives_ok($$ insert into public.notification_preferences (user_id, join_requests) values (pg_temp.uid(1), false) $$, 'the captain can turn it off');
select throws_ok($$ insert into public.notification_preferences (user_id, join_requests) values (pg_temp.uid(2), false) $$, '42501', null, 'but not for somebody else');
select throws_ok($$ select public.enqueue_notification(pg_temp.uid(2), 'join_requests', 'T', 'B', '/', 'x') $$, '42501', null, 'nobody can send one themselves');
reset role;
select pg_temp.act_as(7);
select public.request_to_join('DAWNPTRL');
select is((select count(*)::int from public.notification_outbox where user_id = pg_temp.uid(1) and kind = 'join_requests' and sent_at is null), 0, 'then nothing rings');
select is((select count(*)::int from public.squad_join_requests where user_id = pg_temp.uid(7) and status = 'pending'), 1, 'and the request is there all the same');

-- A day's worth -----------------------------------------------------------------------------------------
select is((select count(*)::int from generate_series(1, 9) n where public.enqueue_notification(pg_temp.uid(9), 'join_requests', 'T', 'B', '/squad', 'cap:' || n)), 6,
  'at most six a day');

select * from finish();
rollback;
