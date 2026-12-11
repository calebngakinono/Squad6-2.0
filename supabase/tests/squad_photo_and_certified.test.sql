begin;
select plan(17);

-- Squad 1: captain A and member B. C is in no squad.
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a9', 'a9@example.com'),
  ('00000000-0000-0000-0000-0000000000b9', 'b9@example.com'),
  ('00000000-0000-0000-0000-0000000000c9', 'c9@example.com');
insert into public.squads (id, name, city_id, created_by) values
  ('5e000000-0000-0000-0000-000000000009', 'Picture Squad', 5506956, '00000000-0000-0000-0000-0000000000a9');
insert into public.squad_members (squad_id, user_id, role) values
  ('5e000000-0000-0000-0000-000000000009', '00000000-0000-0000-0000-0000000000a9', 'captain'),
  ('5e000000-0000-0000-0000-000000000009', '00000000-0000-0000-0000-0000000000b9', 'member');

create function pg_temp.as_user(u text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true);
$$;
create function pg_temp.upload(path text, owner_id text) returns void language sql as $$
  insert into storage.objects (bucket_id, name, owner_id) values ('squad-avatars', path, owner_id);
$$;

set local role authenticated;

-- Squad picture ----------------------------------------------------------------------------------
select pg_temp.as_user('00000000-0000-0000-0000-0000000000b9');
select throws_ok($$select pg_temp.upload('5e000000-0000-0000-0000-000000000009/m.jpg', '00000000-0000-0000-0000-0000000000b9')$$,
  '42501', null, 'a member cannot upload a squad picture');
select throws_ok($$select public.set_squad_photo(null)$$, 'P0001', 'not_captain', 'nor set one');

select pg_temp.as_user('00000000-0000-0000-0000-0000000000c9');
select throws_ok($$select public.set_squad_photo(null)$$, 'P0001', 'not_in_squad', 'someone with no squad has no picture to set');

select pg_temp.as_user('00000000-0000-0000-0000-0000000000a9');
select throws_ok($$select pg_temp.upload('5e000000-0000-0000-0000-000000000001/x.jpg', '00000000-0000-0000-0000-0000000000a9')$$,
  '42501', null, 'the captain cannot upload into another squad''s folder');
select lives_ok($$select pg_temp.upload('5e000000-0000-0000-0000-000000000009/one.jpg', '00000000-0000-0000-0000-0000000000a9')$$,
  'the captain uploads into the squad''s folder');
select pg_temp.upload('5e000000-0000-0000-0000-000000000009/spare.jpg', '00000000-0000-0000-0000-0000000000a9');
select throws_ok($$select public.set_squad_photo('5e000000-0000-0000-0000-000000000009/missing.jpg')$$, 'P0001', 'invalid_photo',
  'the picture must be an uploaded file in the squad''s folder');
select is(public.set_squad_photo('5e000000-0000-0000-0000-000000000009/one.jpg'), null, 'the first picture returns no old one');
select throws_ok($$update public.squads set photo_path = 'x' where id = '5e000000-0000-0000-0000-000000000009'$$,
  '42501', null, 'the picture is set only through set_squad_photo');

select pg_temp.as_user('00000000-0000-0000-0000-0000000000c9');
select is((select count(*)::int from storage.objects where bucket_id = 'squad-avatars'), 1,
  'anyone signed in sees the current picture, not the spare file');
select is((select photo_path from public.squad_photos(array['5e000000-0000-0000-0000-000000000009'::uuid])),
  '5e000000-0000-0000-0000-000000000009/one.jpg', 'squad_photos maps a squad to its picture');
select lives_ok($$select public.report_squad_photo('5e000000-0000-0000-0000-000000000009/one.jpg', 'Not okay')$$,
  'an athlete outside the squad can report it');

select pg_temp.as_user('00000000-0000-0000-0000-0000000000b9');
select throws_ok($$select public.report_squad_photo('5e000000-0000-0000-0000-000000000009/one.jpg')$$, 'P0001', 'photo_not_found',
  'members don''t report their own squad''s picture');

select pg_temp.as_user('00000000-0000-0000-0000-0000000000a9');
select is(public.set_squad_photo(null), '5e000000-0000-0000-0000-000000000009/one.jpg', 'removing it returns the old file to delete');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000c9');
select is((select count(*)::int from storage.objects where bucket_id = 'squad-avatars'), 0, 'a removed picture stops being readable at once');

-- Certified ---------------------------------------------------------------------------------------
select pg_temp.as_user('00000000-0000-0000-0000-0000000000c9');
select throws_ok($$update public.profiles set certified_at = now() where id = '00000000-0000-0000-0000-0000000000c9'$$,
  '42501', null, 'nobody certifies themselves');
reset role;
update public.profiles set certified_at = now() where id = '00000000-0000-0000-0000-0000000000a9';
set local role authenticated;
select is((select array_agg(user_id) from public.certified_athletes(array['00000000-0000-0000-0000-0000000000a9'::uuid, '00000000-0000-0000-0000-0000000000c9'::uuid])),
  array['00000000-0000-0000-0000-0000000000a9'::uuid], 'certified_athletes lists only certified athletes');
select set_config('request.jwt.claims', '', true);
select is((select count(*)::int from public.certified_athletes(array['00000000-0000-0000-0000-0000000000a9'::uuid])), 0,
  'and answers nothing to someone not signed in');

select * from finish();
rollback;
