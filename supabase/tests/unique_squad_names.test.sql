begin;
select plan(9);

-- Squad names are unique, ignoring capitals and extra spaces; archived squads free their name.
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000009a1', 'na@example.com'),
  ('00000000-0000-0000-0000-0000000009b1', 'nb@example.com'),
  ('00000000-0000-0000-0000-0000000009c1', 'nc@example.com');
create function pg_temp.as_user(c text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-0000000009' || c || '1', 'role', 'authenticated')::text, true);
$$;
grant execute on function pg_temp.as_user(text) to authenticated, anon;

set local role authenticated;
select pg_temp.as_user('a');
select ok(public.squad_name_available('Iron  Wolves'), 'a new name is available');
select lives_ok($$select public.create_squad('  Iron   Wolves ', 5419384)$$, 'and can be used');
select is((select name from public.squads where created_by = '00000000-0000-0000-0000-0000000009a1'), 'Iron Wolves',
  'extra spaces are tidied');

select pg_temp.as_user('b');
select ok(not public.squad_name_available('iron wolves'), 'the same name in other capitals is taken');
select ok(not public.squad_name_available('x'), 'a name that is too short is not available');
select throws_ok($$select public.create_squad('IRON WOLVES', 5419384)$$, 'P0001', 'squad_name_taken',
  'creating a squad with a taken name is refused');
select lives_ok($$select public.create_squad('Iron Wolves 2', 5419384)$$, 'a different name works');

reset role;
update public.squads set archived_at = now() where name = 'Iron Wolves';
set local role authenticated;
select pg_temp.as_user('c');
select ok(public.squad_name_available('Iron Wolves'), 'an archived squad frees its name');

reset role;
set local role anon;
select throws_ok($$select public.squad_name_available('Anything')$$, '42501', null, 'visitors who are not signed in cannot check');

select * from finish();
rollback;
