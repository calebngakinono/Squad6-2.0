begin;
select plan(14);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'a@example.com'),
  ('00000000-0000-0000-0000-00000000000b', 'b@example.com');

create function pg_temp.act_as(c text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-00000000000' || c)::text, true);
$$;
grant execute on function pg_temp.act_as(text) to authenticated, anon;

select ok((select relrowsecurity from pg_class where oid = 'public.strength_prefs'::regclass), 'RLS is on');

set local role authenticated;

-- The owner can save, read and change their own row.
select pg_temp.act_as('a');
select lives_ok($$insert into public.strength_prefs (user_id, prefs) values ('00000000-0000-0000-0000-00000000000a', '{"access":"gym"}')$$,
  'the owner can save their preferences');
select is((select prefs->>'access' from public.strength_prefs where user_id = '00000000-0000-0000-0000-00000000000a'), 'gym',
  'the owner can read them');
update public.strength_prefs set prefs = '{"access":"dumbbells"}', updated_at = now() where user_id = '00000000-0000-0000-0000-00000000000a';
select is((select prefs->>'access' from public.strength_prefs where user_id = '00000000-0000-0000-0000-00000000000a'), 'dumbbells',
  'the owner can change them');
select throws_ok($$insert into public.strength_prefs (user_id, prefs) values ('00000000-0000-0000-0000-00000000000a', '[1,2]')$$, '23514', null,
  'preferences must be an object');
select throws_ok(format($$update public.strength_prefs set prefs = %L where user_id = '00000000-0000-0000-0000-00000000000a'$$,
  jsonb_build_object('x', repeat('a', 5000))), '23514', null, 'preferences are kept small');

-- Nobody else can save, see or change them.
select throws_ok($$insert into public.strength_prefs (user_id, prefs) values ('00000000-0000-0000-0000-00000000000b', '{}')$$, '42501', null,
  'cannot save preferences for someone else');
select pg_temp.act_as('b');
select is((select count(*) from public.strength_prefs), 0::bigint, 'another athlete sees nothing');
update public.strength_prefs set prefs = '{"access":"bodyweight"}' where user_id = '00000000-0000-0000-0000-00000000000a';
select lives_ok($$insert into public.strength_prefs (user_id, prefs) values ('00000000-0000-0000-0000-00000000000b', '{"access":"gym"}')$$,
  'b can save their own');
select throws_ok($$update public.strength_prefs set user_id = '00000000-0000-0000-0000-00000000000a'$$, '42501', null,
  'b cannot move their row onto a');
select throws_ok($$delete from public.strength_prefs$$, '42501', null, 'rows are not deleted by hand');

reset role;
select is((select prefs->>'access' from public.strength_prefs where user_id = '00000000-0000-0000-0000-00000000000a'), 'dumbbells',
  'another athlete could not change them');

set local role anon;
select throws_ok($$select * from public.strength_prefs$$, '42501', null, 'signed out: no access');

-- Deleting the account removes the row.
set local role authenticated;
select pg_temp.act_as('b');
select public.delete_my_account();
reset role;
select is((select count(*) from public.strength_prefs where user_id = '00000000-0000-0000-0000-00000000000b'), 0::bigint,
  'delete_my_account() removes the preferences');

select * from finish();
rollback;
