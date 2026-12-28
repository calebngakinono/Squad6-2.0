begin;
select plan(30);

-- M moderates; A, B, C and D are athletes. A posts, B, C and D report.
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-000000000f01', 'mod@example.com'),
  ('00000000-0000-0000-0000-000000000a01', 'ma@example.com'),
  ('00000000-0000-0000-0000-000000000b01', 'mb@example.com'),
  ('00000000-0000-0000-0000-000000000c01', 'mc@example.com'),
  ('00000000-0000-0000-0000-000000000d01', 'md@example.com');
update public.profiles set display_name = 'Mod ' || right(id::text, 3) where id::text like '00000000-0000-0000-0000-000000000%';
insert into public.moderators (user_id) values ('00000000-0000-0000-0000-000000000f01');

create function pg_temp.as_user(c text) returns void language sql as $$
  select set_config('request.jwt.claims',
    json_build_object('sub', '00000000-0000-0000-0000-000000000' || c || '1', 'role', 'authenticated')::text, true);
$$;
create function pg_temp.uid(c text) returns uuid language sql as $$ select ('00000000-0000-0000-0000-000000000' || c || '1')::uuid $$;
create temp table ids (k text primary key, id uuid);
grant all on ids to authenticated;
create function pg_temp.id(key text) returns uuid language sql as $$ select id from ids where k = key $$;
grant execute on all functions in schema pg_temp to authenticated;

set local role authenticated;

-- Only moderators ---------------------------------------------------------------------------------------
select pg_temp.as_user('a0');
select ok(not public.is_moderator(), 'an athlete is not a moderator');
select throws_ok($$select * from public.mod_reports()$$, '42501', null, 'an athlete cannot read the report queue');
select throws_ok($$select public.mod_set_certified(pg_temp.uid('a0'), true)$$, '42501', null, 'an athlete cannot certify themselves');
select throws_ok($$select public.mod_set_suspended(pg_temp.uid('b0'), true, 'x')$$, '42501', null, 'an athlete cannot suspend anyone');
select throws_ok($$select * from public.moderation_actions$$, '42501', null, 'the log is not readable directly');

-- Word filter -----------------------------------------------------------------------------------------
select throws_ok($$select public.create_social_post('text', 'you should KYS')$$, 'P0001', 'content_not_allowed',
  'a blocked phrase is refused, whatever its case');
select throws_ok($$select public.create_social_post('text', 'go k1ll y0urself')$$, 'P0001', 'content_not_allowed',
  'common character swaps are undone before matching');
select lives_ok($$select public.create_social_post('text', 'Great class today, kicked my assignment')$$,
  'only whole words match (class, assignment)');
select throws_ok($$update public.profiles set display_name = 'retard' where id = pg_temp.uid('a0')$$, 'P0001', 'content_not_allowed',
  'display names are filtered too');

-- Reports reach the queue and the moderators ------------------------------------------------------------
insert into ids select 'post', public.create_social_post('text', 'Reported words here');
select pg_temp.as_user('b0');
select public.report_social(post => pg_temp.id('post'), reason => 'rude');
select pg_temp.as_user('c0');
select public.report_social(post => pg_temp.id('post'));
select pg_temp.as_user('d0');
select public.report_social(post => pg_temp.id('post'));
reset role;
select is((select count(*)::int from public.notification_outbox where user_id = pg_temp.uid('f0') and kind = 'moderation'), 1,
  'moderators get one push for a reported post, not one per report');
set local role authenticated;

select pg_temp.as_user('f0');
select ok(public.is_moderator(), 'the moderator is recognised');
select is((select social from public.mod_overview()), 1, 'the overview counts the open item');
select is((select report_count from public.mod_reports() where target_id = pg_temp.id('post')), 3, 'the queue shows the post with its three reports');
select is((select reasons from public.mod_reports() where target_id = pg_temp.id('post')), array['rude'], 'with the reasons given');
select ok((select hidden from public.mod_reports() where target_id = pg_temp.id('post')), 'and that three reports hid it');

-- Dismiss: shown again ------------------------------------------------------------------------------------
select public.mod_dismiss_reports('social_post', pg_temp.id('post'), 'Fine on review');
reset role;
select ok((select hidden_at is null from public.social_posts where id = pg_temp.id('post')), 'dismissing shows a hidden post again');
set local role authenticated;
select is((select count(*)::int from public.mod_reports() where target_id = pg_temp.id('post')), 0, 'and closes its reports');

-- Remove for good -----------------------------------------------------------------------------------------
select pg_temp.as_user('a0');
insert into ids select 'post2', public.create_social_post('text', 'Second post');
select pg_temp.as_user('b0');
select public.report_social(post => pg_temp.id('post2'));
select pg_temp.as_user('f0');
select is(public.mod_remove_content('social_post', pg_temp.id('post2'), 'Abuse'), '[]'::jsonb, 'removing returns the files to delete (none for text)');
reset role;
select ok((select deleted_at is not null and body is null from public.social_posts where id = pg_temp.id('post2')),
  'a removed post is gone for everyone, its author included');
set local role authenticated;
select is((select snapshot ->> 'body' from public.mod_log() where action = 'remove' limit 1), 'Second post',
  'the log keeps a copy of what was removed');

-- A squad chat message (squad_messages has its own kind column; this once failed as ambiguous).
reset role;
insert into public.squads (id, name, city) values ('0f000000-0000-0000-0000-0000000000c1', 'Mod Chat Squad', 'x');
insert into public.squad_members (squad_id, user_id, role) values ('0f000000-0000-0000-0000-0000000000c1', pg_temp.uid('a0'), 'captain');
insert into public.squad_messages (id, squad_id, user_id, body)
  values ('0f000000-0000-0000-0000-0000000000c2', '0f000000-0000-0000-0000-0000000000c1', pg_temp.uid('a0'), 'Rude chat line');
set local role authenticated;
select lives_ok($$select public.mod_remove_content('chat', '0f000000-0000-0000-0000-0000000000c2', 'Abuse')$$,
  'a moderator can remove a squad chat message');
reset role;
select ok((select deleted_at is not null and body is null from public.squad_messages where id = '0f000000-0000-0000-0000-0000000000c2'),
  'the chat message is gone');
set local role authenticated;

-- Suspension ------------------------------------------------------------------------------------------
select public.mod_set_suspended(pg_temp.uid('a0'), true, 'Repeated abuse');
select throws_ok($$select public.mod_set_suspended(pg_temp.uid('f0'), true, 'x')$$, 'P0001', 'cannot_suspend_self', 'a moderator cannot suspend themselves');
select pg_temp.as_user('a0');
select throws_ok($$select public.create_social_post('text', 'Hello again')$$, 'P0001', 'account_suspended', 'a suspended athlete cannot post');
select throws_ok($$select public.toggle_social_like(pg_temp.id('post'))$$, 'P0001', 'account_suspended', 'or like');
select pg_temp.as_user('f0');
select public.mod_set_suspended(pg_temp.uid('a0'), false);
select pg_temp.as_user('a0');
select lives_ok($$select public.create_social_post('text', 'Back again')$$, 'lifting the suspension lets them post again');

-- Certified badge and renames ----------------------------------------------------------------------------
select pg_temp.as_user('f0');
select public.mod_set_certified(pg_temp.uid('b0'), true);
select ok((select certified from public.mod_search_accounts('mb@example.com')), 'certifying shows on the account (found by email)');
select public.mod_rename('account', pg_temp.uid('c0'), 'Athlete C', 'Name was offensive');
select is((select display_name from public.profiles where id = pg_temp.uid('c0')), 'Athlete C', 'a moderator can replace a display name');

-- Word list ------------------------------------------------------------------------------------------------
select public.mod_add_blocked_term('  Bad  Phrase!! ');
select ok(exists (select 1 from public.mod_blocked_terms() where term = 'bad phrase'), 'terms are stored normalised');
select pg_temp.as_user('b0');
select throws_ok($$select public.create_social_post('text', 'what a bad-phrase that is')$$, 'P0001', 'content_not_allowed',
  'a new term applies at once');

select * from finish();
rollback;
