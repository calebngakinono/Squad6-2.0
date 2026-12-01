begin;
select plan(5);

insert into auth.users (id, email) values ('00000000-0000-0000-0000-00000000000a', 'a@example.com');

select is((select public from storage.buckets where id = 'exercise-videos'), true, 'exercise videos are public to watch');
select is((select allowed_mime_types from storage.buckets where id = 'exercise-videos'), array['video/mp4'], 'only mp4 files');

-- A clip uploaded by the sync script (the secret key bypasses policies; here, the table owner).
insert into storage.objects (bucket_id, name) values ('exercise-videos', 'bench_press.v1.mp4');

set local role authenticated;
select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-00000000000a')::text, true);
select throws_ok($$insert into storage.objects (bucket_id, name, owner_id) values ('exercise-videos', 'mine.mp4', '00000000-0000-0000-0000-00000000000a')$$,
  '42501', null, 'signed-in people cannot upload videos');
update storage.objects set name = 'renamed.mp4' where bucket_id = 'exercise-videos';

reset role;
select is((select name from storage.objects where bucket_id = 'exercise-videos'), 'bench_press.v1.mp4', 'nor rename them (no update policy)');

set local role anon;
select throws_ok($$insert into storage.objects (bucket_id, name) values ('exercise-videos', 'x.mp4')$$, '42501', null,
  'visitors cannot upload videos');

select * from finish();
rollback;
