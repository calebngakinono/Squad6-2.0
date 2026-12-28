begin;
select plan(59);

-- Squad 1: captain A and member B. Squad 2: D. C is in no squad. A, B and C live in the same city.
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000005a1', 'sa@example.com'),
  ('00000000-0000-0000-0000-0000000005b1', 'sb@example.com'),
  ('00000000-0000-0000-0000-0000000005c1', 'sc@example.com'),
  ('00000000-0000-0000-0000-0000000005d1', 'sd@example.com'),
  ('00000000-0000-0000-0000-0000000005e1', 'se@example.com');
update public.profiles set city_id = 5506956, display_name = 'P' || right(id::text, 3)
  where id::text like '00000000-0000-0000-0000-0000000005%';
update public.profiles set city_id = null where id = '00000000-0000-0000-0000-0000000005d1';
update public.profile_private set home_timezone = 'America/Denver' where user_id = '00000000-0000-0000-0000-0000000005a1';
insert into public.squads (id, name, city_id, created_by) values
  ('5f000000-0000-0000-0000-000000000001', 'Social Test', 5506956, '00000000-0000-0000-0000-0000000005a1'),
  ('5f000000-0000-0000-0000-000000000002', 'Other Social', 5506956, '00000000-0000-0000-0000-0000000005d1');
insert into public.squad_members (squad_id, user_id, role, joined_at) values
  ('5f000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-0000000005a1', 'captain', now() - interval '10 days'),
  ('5f000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-0000000005b1', 'member', now() - interval '10 days'),
  ('5f000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-0000000005d1', 'captain', now() - interval '10 days');

create function pg_temp.as_user(c text) returns void language sql as $$
  select set_config('request.jwt.claims',
    json_build_object('sub', '00000000-0000-0000-0000-0000000005' || c || '1', 'role', 'authenticated')::text, true);
$$;
create function pg_temp.upload(path text, owner_id text) returns void language sql as $$
  insert into storage.objects (bucket_id, name, owner_id) values ('social-media', path, owner_id);
$$;
create temp table ids (k text primary key, id uuid);
grant all on ids to authenticated;
create function pg_temp.id(key text) returns uuid language sql as $$ select id from ids where k = key $$;
create function pg_temp.seen(c text, scope text, post text) returns boolean language sql as $$
  select exists (select 1 from public.social_list(scope) where id = pg_temp.id(post));
$$;
grant execute on all functions in schema pg_temp to authenticated;

set local role authenticated;

-- Posting -------------------------------------------------------------------------------------------
select pg_temp.as_user('c');
insert into ids select 'c_text', public.create_social_post('text', ' Day one. Walked 20 minutes. ');
select is((select body from public.social_posts where id = pg_temp.id('c_text')), 'Day one. Walked 20 minutes.',
  'someone without a squad can post to everyone (trimmed)');
select throws_ok($$select public.create_social_post('text', 'hi', 'squad')$$, 'P0001', 'no_squad',
  'squad-only posts need a squad');
select throws_ok($$select public.create_social_post('text', '   ')$$, 'P0001', 'empty_post', 'an empty post is refused');
select throws_ok($$insert into public.social_posts (author_id, kind, body) values ('00000000-0000-0000-0000-0000000005c1', 'text', 'x')$$,
  '42501', null, 'posts are written only through the functions');

select pg_temp.as_user('a');
insert into ids select 'a_squad', public.create_social_post('text', 'Squad only: Thursday 6am?', 'squad');
insert into ids select 'a_public', public.create_social_post('text', 'New PR on deadlift');
select pg_temp.upload('00000000-0000-0000-0000-0000000005a1/p1.jpg', '00000000-0000-0000-0000-0000000005a1');
select throws_ok($$select public.create_social_post('photo', null, 'everyone', '00000000-0000-0000-0000-0000000005b1/x.jpg', 10, 10)$$,
  'P0001', 'invalid_media', 'a photo must be a file in my own folder');
insert into ids select 'a_photo', public.create_social_post('photo', 'Morning light', 'everyone', '00000000-0000-0000-0000-0000000005a1/p1.jpg', 800, 600);
select throws_ok($$select public.create_social_post('photo', null, 'everyone', '00000000-0000-0000-0000-0000000005a1/p1.jpg', 10, 10)$$,
  'P0001', 'invalid_media', 'a file can be used by one post only');

-- Who sees what ------------------------------------------------------------------------------------
select pg_temp.as_user('b');
select ok(pg_temp.seen('b', 'everyone', 'a_squad'), 'squadmates see a squad-only post');
select pg_temp.as_user('c');
select ok(not pg_temp.seen('c', 'everyone', 'a_squad'), 'people outside the squad do not');
select ok(pg_temp.seen('c', 'everyone', 'a_public'), 'everyone sees a public post');
select ok(pg_temp.seen('c', 'city', 'a_public'), 'and it shows under my city when we share one');
select is((select count(*)::int from storage.objects where bucket_id = 'social-media'), 1, 'a post''s photo is readable by its viewers');
select is((select count(*)::int from public.social_posts), 1, 'clients read only their own rows directly');
select pg_temp.as_user('d');
select ok(not pg_temp.seen('d', 'everyone', 'a_squad'), 'another squad does not see a squad-only post');
select ok(not pg_temp.seen('d', 'city', 'a_public'), 'without a city, the city feed is empty');

-- Likes and comments -------------------------------------------------------------------------------
select pg_temp.as_user('c');
select is(public.toggle_social_like(pg_temp.id('a_public')), true, 'a like is added');
select is((select like_count from public.social_list('post', pg_temp.id('a_public'))), 1, 'and counted');
select is(public.toggle_social_like(pg_temp.id('a_public')), false, 'liking again takes it back');
select throws_ok(format($$select public.toggle_social_like(%L)$$, pg_temp.id('a_squad')), 'P0001', 'post_not_found',
  'I cannot like a post I cannot see');
insert into ids select 'c_comment', public.add_social_comment(pg_temp.id('a_public'), 'Huge! What weight?');
select is((select comment_count from public.social_list('post', pg_temp.id('a_public'))), 1, 'a comment is counted');
select pg_temp.as_user('d');
select throws_ok(format($$select public.delete_social_comment(%L)$$, pg_temp.id('c_comment')), 'P0001', 'comment_not_found',
  'others cannot delete a comment');
select pg_temp.as_user('a');
select is((select can_delete from public.social_comments_for(pg_temp.id('a_public')) where id = pg_temp.id('c_comment')), true,
  'the post''s author can remove comments on it');

-- My own squad ---------------------------------------------------------------------------------------
select pg_temp.as_user('b');
select ok(pg_temp.seen('b', 'following', 'a_squad'), 'what is posted to my squad reaches me without following anybody');
select ok(pg_temp.seen('b', 'following', 'a_public'), 'and so do my squad mates'' posts for everyone');
select ok(not pg_temp.seen('b', 'trending', 'a_public'), 'but not a second time under trending');
select is((select following_author from public.social_list('following') where id = pg_temp.id('a_public')), false,
  'being in one squad doesn''t mean that I follow them');
reset role;
update public.squad_members set left_at = now(), left_reason = 'left' where user_id = '00000000-0000-0000-0000-0000000005b1';
set local role authenticated;
select ok(not pg_temp.seen('b', 'following', 'a_public'), 'once I have left the squad, only people I follow do');
reset role;
update public.squad_members set left_at = null, left_reason = null where user_id = '00000000-0000-0000-0000-0000000005b1';
set local role authenticated;

-- Following and the For you feed ---------------------------------------------------------------------
select pg_temp.as_user('d');
select throws_ok($$select public.follow_user('00000000-0000-0000-0000-0000000005d1')$$, 'P0001', 'cannot_follow_self',
  'I cannot follow myself');
select ok(pg_temp.seen('d', 'trending', 'c_text'), 'before following, a post shows under trending');
select public.follow_user('00000000-0000-0000-0000-0000000005c1');
select ok(pg_temp.seen('d', 'following', 'c_text'), 'after following, it shows first, under following');
select ok(not pg_temp.seen('d', 'trending', 'c_text'), 'and not again under trending');
select public.follow_squad('5f000000-0000-0000-0000-000000000001');
select ok(pg_temp.seen('d', 'following', 'a_public'), 'following a squad shows its members'' public posts');
select ok(not pg_temp.seen('d', 'following', 'a_squad'), 'but never its squad-only posts');
select is((select followers || '/' || i_follow::text from public.social_squad('5f000000-0000-0000-0000-000000000001')), '1/true',
  'the squad page counts followers');
select is((select followers from public.social_profile('00000000-0000-0000-0000-0000000005c1')), 1, 'a profile counts followers');

-- Blocking -----------------------------------------------------------------------------------------
select pg_temp.as_user('c');
select public.follow_user('00000000-0000-0000-0000-0000000005b1');
select pg_temp.as_user('b');
select public.block_user('00000000-0000-0000-0000-0000000005c1');
select ok(not pg_temp.seen('b', 'everyone', 'c_text'), 'blocking hides their posts from me');
select pg_temp.as_user('c');
select throws_ok($$select * from public.social_profile('00000000-0000-0000-0000-0000000005b1')$$, 'P0001', 'profile_not_found',
  'and hides my profile from them');
select is((select count(*)::int from public.user_follows), 0, 'and ends their follow');

-- Reporting ----------------------------------------------------------------------------------------
select throws_ok(format($$select public.report_social(%L)$$, pg_temp.id('c_text')), 'P0001', 'cannot_report_own',
  'I cannot report my own post');
select public.report_social(pg_temp.id('a_public'));
select pg_temp.as_user('d');
select public.report_social(pg_temp.id('a_public'), null, 'spam');
select pg_temp.as_user('e');
select ok(pg_temp.seen('e', 'everyone', 'a_public'), 'two reports do not hide a post');
select public.report_social(pg_temp.id('a_public'));
select ok(not pg_temp.seen('e', 'everyone', 'a_public'), 'the third report hides it until it is reviewed');
select pg_temp.as_user('a');
select is((select hidden from public.social_list('post', pg_temp.id('a_public'))), true, 'its author still sees it, marked hidden');

-- Deleting -----------------------------------------------------------------------------------------
select is(public.delete_social_post(pg_temp.id('a_photo')), array['00000000-0000-0000-0000-0000000005a1/p1.jpg'],
  'deleting returns the file to remove');
select pg_temp.as_user('c');
select is((select count(*)::int from storage.objects where bucket_id = 'social-media'), 0,
  'a deleted post''s photo is no longer readable');
select throws_ok(format($$select public.delete_social_post(%L)$$, pg_temp.id('a_public')), 'P0001', 'post_not_found',
  'only the author can delete a post');

-- Sharing a workout ----------------------------------------------------------------------------------
select pg_temp.as_user('a');
insert into ids select 'w', (public.start_workout(gen_random_uuid(), 'run', now() - interval '40 minutes')).id;
select public.finish_workout(pg_temp.id('w'), 1, gen_random_uuid());
insert into ids select 'a_workout', public.share_workout_to_social(pg_temp.id('w'), 'Easy 40');
select is((select card ->> 'activity' || '/' || (card ->> 'active_minutes') || '/' || coalesce(card ->> 'distance_m', 'none')
           from public.social_list('post', pg_temp.id('a_workout'))), 'run/40/none',
  'a shared workout shows activity and minutes, and no distance unless chosen');
select throws_ok(format($$select public.share_workout_to_social(%L)$$, pg_temp.id('w')), 'P0001', 'already_shared',
  'a workout is shared once');
select pg_temp.as_user('b');
select throws_ok(format($$select public.share_workout_to_social(%L)$$, pg_temp.id('w')), 'P0001', 'workout_not_found',
  'nobody can share someone else''s workout');

-- Sharing an achievement -------------------------------------------------------------------------------
reset role;
insert into public.athlete_achievements (id, user_id, definition_key, criteria_version, award_key, earned_at, period_id, scope, stats) values
  ('5a000000-0000-4000-8000-000000000001', '00000000-0000-0000-0000-0000000005a1', 'city_champion', 1, 'test:social:title', '2026-12-15', '2026-fall', 'city', '{"place": "Denver", "points": 2486}'),
  ('5a000000-0000-4000-8000-000000000002', '00000000-0000-0000-0000-0000000005a1', 'workouts_25', 1, 'test:social:milestone', '2026-12-04', null, null, '{"accepted_workouts": 25}');
insert into public.squad_achievements (id, squad_id, definition_key, criteria_version, award_key, earned_at, period_id, scope, stats) values
  ('5a000000-0000-4000-8000-000000000003', '5f000000-0000-0000-0000-000000000001', 'squad_of_the_month', 1, 'test:social:month', '2026-11-08', '2026-10', 'city', '{"place": "Denver"}');
set local role authenticated;

select pg_temp.as_user('a');
insert into ids select 'a_title', public.share_achievement_to_social('5a000000-0000-4000-8000-000000000001', ' All fall. ');
select is((select kind || ': ' || body from public.social_list('post', pg_temp.id('a_title'))), 'achievement: All fall.',
  'an achievement can be shared with a few words');
select is((select card - 'earned_at' from public.social_list('post', pg_temp.id('a_title'))),
  '{"achievement": "5a000000-0000-4000-8000-000000000001", "name": "City Champion", "artwork": "trophy:city-1", "period_id": "2026-fall", "place": "Denver"}'::jsonb,
  'its card says what it is, where and for which season, and none of the numbers behind it');
insert into ids select 'a_milestone', public.share_achievement_to_social('5a000000-0000-4000-8000-000000000002', null, 'squad');
select is((select (card ->> 'earned_at')::timestamptz from public.social_list('post', pg_temp.id('a_milestone'))), '2026-12-04'::timestamptz,
  'a milestone says when it was earned');
select throws_ok($$select public.share_achievement_to_social('5a000000-0000-4000-8000-000000000001')$$, 'P0001', 'already_shared',
  'an achievement is shared once');

select pg_temp.as_user('b');
select throws_ok($$select public.share_achievement_to_social('5a000000-0000-4000-8000-000000000001')$$, 'P0001', 'achievement_not_found',
  'nobody can share someone else''s achievement');
insert into ids select 'b_squad', public.share_achievement_to_social('5a000000-0000-4000-8000-000000000003');
select is((select card -> 'squad' from public.social_list('post', pg_temp.id('b_squad'))),
  '{"id": "5f000000-0000-0000-0000-000000000001", "name": "Social Test"}'::jsonb, 'a member can share what the squad won');
select pg_temp.as_user('a');
select lives_ok($$select public.share_achievement_to_social('5a000000-0000-4000-8000-000000000003')$$, 'and so can everybody else in it');
select pg_temp.as_user('d');
select throws_ok($$select public.share_achievement_to_social('5a000000-0000-4000-8000-000000000003')$$, 'P0001', 'achievement_not_found',
  'somebody from another squad can''t');

reset role;
update public.athlete_achievements set revoked_at = now(), revoked_reason = 'test' where id = '5a000000-0000-4000-8000-000000000001';
set local role authenticated;
select pg_temp.as_user('b');
select is((select count(*)::int from public.social_list('post', pg_temp.id('a_title'))), 0, 'an achievement that is taken back takes its post with it');
select is((select count(*)::int from public.social_list('post', pg_temp.id('a_milestone'))), 1, 'and leaves the others alone');
select pg_temp.as_user('a');
select throws_ok($$select public.share_achievement_to_social('5a000000-0000-4000-8000-000000000001')$$, 'P0001', 'achievement_not_found',
  'and it can''t be shared again');

set local role anon;
select throws_ok($$select public.create_social_post('text', 'hi')$$, '42501', null, 'visitors cannot post');

select * from finish();
rollback;
