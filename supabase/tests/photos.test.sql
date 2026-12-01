begin;
select plan(23);

-- Squad 1: captain A and member B. Squad 2: D. C is in no squad.
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a7', 'a7@example.com'),
  ('00000000-0000-0000-0000-0000000000b7', 'b7@example.com'),
  ('00000000-0000-0000-0000-0000000000c7', 'c7@example.com'),
  ('00000000-0000-0000-0000-0000000000d7', 'd7@example.com');
insert into public.squads (id, name, city_id, created_by) values
  ('5e000000-0000-0000-0000-000000000001', 'Photo Test', 5506956, '00000000-0000-0000-0000-0000000000a7'),
  ('5e000000-0000-0000-0000-000000000002', 'Other Squad', 5506956, '00000000-0000-0000-0000-0000000000d7');
insert into public.squad_members (squad_id, user_id, role, joined_at) values
  ('5e000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-0000000000a7', 'captain', now() - interval '10 days'),
  ('5e000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-0000000000b7', 'member', now() - interval '10 days'),
  ('5e000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-0000000000d7', 'captain', now() - interval '10 days');

create function pg_temp.as_user(u text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true);
$$;
create function pg_temp.upload(bucket text, path text, owner_id text) returns void language sql as $$
  insert into storage.objects (bucket_id, name, owner_id) values (bucket, path, owner_id);
$$;
create temp table ids (k text primary key, id uuid);
grant all on ids to authenticated;

set local role authenticated;

-- Profile pictures -------------------------------------------------------------------------------
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a7');
select lives_ok($$select pg_temp.upload('avatars', '00000000-0000-0000-0000-0000000000a7/one.jpg', '00000000-0000-0000-0000-0000000000a7')$$,
  'I can upload a picture to my own folder');
select pg_temp.upload('avatars', '00000000-0000-0000-0000-0000000000a7/old.jpg', '00000000-0000-0000-0000-0000000000a7');
select throws_ok($$select pg_temp.upload('avatars', '00000000-0000-0000-0000-0000000000b7/x.jpg', '00000000-0000-0000-0000-0000000000a7')$$,
  '42501', null, 'but not into someone else''s');
select throws_ok($$select public.set_my_avatar('00000000-0000-0000-0000-0000000000b7/x.jpg')$$, 'P0001', 'invalid_photo',
  'a picture must be a file in my own folder');
select is(public.set_my_avatar('00000000-0000-0000-0000-0000000000a7/one.jpg'), null, 'setting my first picture returns no old one');
select throws_ok($$update public.profiles set avatar_path = 'x' where id = '00000000-0000-0000-0000-0000000000a7'$$,
  '42501', null, 'the picture is set only through set_my_avatar');

select pg_temp.as_user('00000000-0000-0000-0000-0000000000c7');
select is((select count(*)::int from storage.objects where bucket_id = 'avatars' and name like '%/one.jpg'), 1,
  'anyone signed in sees a current picture');
select is((select count(*)::int from storage.objects where bucket_id = 'avatars' and name like '%/old.jpg'), 0,
  'but not an old file that is no one''s picture');
select is((select avatar_path from public.profile_avatars(array['00000000-0000-0000-0000-0000000000a7'::uuid])),
  '00000000-0000-0000-0000-0000000000a7/one.jpg', 'profile_avatars maps an id to its picture');
select public.report_profile_photo('00000000-0000-0000-0000-0000000000a7/one.jpg', 'Not a person');
select lives_ok($$select public.report_profile_photo('00000000-0000-0000-0000-0000000000a7/one.jpg')$$, 'reporting twice is harmless');
select is((select count(*)::int from public.profile_photo_reports), 1, 'and counts once');

select pg_temp.as_user('00000000-0000-0000-0000-0000000000a7');
select throws_ok($$select public.report_profile_photo('00000000-0000-0000-0000-0000000000a7/one.jpg')$$, 'P0001', 'photo_not_found',
  'nobody reports their own picture');
select is((select count(*)::int from public.profile_photo_reports), 0, 'and reports are private to the reporter');
select is((select avatar_path from public.athlete_standings(extract(year from now())::int, 'world') where is_me),
  '00000000-0000-0000-0000-0000000000a7/one.jpg', 'the People board carries my picture');
select is(public.set_my_avatar(null), '00000000-0000-0000-0000-0000000000a7/one.jpg', 'removing it returns the old file to delete');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000c7');
select is((select count(*)::int from storage.objects where bucket_id = 'avatars' and name like '%/one.jpg'), 0,
  'a removed picture stops being readable at once');

-- Chat photos ---------------------------------------------------------------------------------------
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a7');
select throws_ok($$select pg_temp.upload('squad-photos', '00000000-0000-0000-0000-0000000000a7/5e000000-0000-0000-0000-000000000002/p.jpg', '00000000-0000-0000-0000-0000000000a7')$$,
  '42501', null, 'nobody uploads into a squad they are not in');
select pg_temp.upload('squad-photos', '00000000-0000-0000-0000-0000000000a7/5e000000-0000-0000-0000-000000000001/p.jpg', '00000000-0000-0000-0000-0000000000a7');
insert into ids select 'photo', id from public.send_squad_photo('00000000-0000-0000-0000-0000000000a7/5e000000-0000-0000-0000-000000000001/p.jpg', 1200, 900, '  After the run  ');
select is((select kind || '/' || body || '/' || photo_width || 'x' || photo_height from public.squad_messages where id = (select id from ids where k = 'photo')),
  'photo/After the run/1200x900', 'a member sends a photo with a caption');
select throws_ok($$select public.send_squad_photo('00000000-0000-0000-0000-0000000000a7/5e000000-0000-0000-0000-000000000001/p.jpg', 10, 10)$$,
  'P0001', 'invalid_photo', 'the same file can''t be sent twice');

select pg_temp.as_user('00000000-0000-0000-0000-0000000000b7');
select is((select count(*)::int from storage.objects where bucket_id = 'squad-photos'), 1, 'teammates can see the photo');
select throws_ok($$select public.send_squad_photo('00000000-0000-0000-0000-0000000000a7/5e000000-0000-0000-0000-000000000001/p.jpg', 10, 10)$$,
  'P0001', 'invalid_photo', 'nobody sends someone else''s file');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000c7');
select is((select count(*)::int from storage.objects where bucket_id = 'squad-photos'), 0, 'people outside the squad cannot');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000d7');
select is((select count(*)::int from storage.objects where bucket_id = 'squad-photos'), 0, 'nor can another squad');

select pg_temp.as_user('00000000-0000-0000-0000-0000000000a7');
select public.delete_squad_message((select id from ids where k = 'photo'));
select pg_temp.as_user('00000000-0000-0000-0000-0000000000b7');
select is((select count(*)::int from storage.objects where bucket_id = 'squad-photos'), 0, 'deleting the message ends access to its photo');

select * from finish();
rollback;
