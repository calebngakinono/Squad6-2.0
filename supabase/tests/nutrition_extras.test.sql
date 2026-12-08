begin;
select plan(11);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000e1', 'e1@example.com'),
  ('00000000-0000-0000-0000-0000000000e2', 'e2@example.com');

create function pg_temp.act_as(who text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-0000000000' || who)::text, true);
$$;
grant execute on function pg_temp.act_as(text) to authenticated, anon;

select ok((select relrowsecurity from pg_class where oid = 'public.water_days'::regclass), 'RLS is on for water_days');

set local role authenticated;
select pg_temp.act_as('e1');

select lives_ok($$ insert into public.water_days (user_id, local_date, ml) values ('00000000-0000-0000-0000-0000000000e1', '2026-12-08', 750) $$,
  'I can log my water');
select lives_ok($$ update public.water_days set ml = 1000 where local_date = '2026-12-08' $$, 'and change it');
select throws_ok($$ insert into public.water_days (user_id, local_date, ml) values ('00000000-0000-0000-0000-0000000000e1', '2026-12-09', 20000) $$,
  '23514', null, 'Impossible amounts are refused');
select throws_ok($$ insert into public.water_days (user_id, local_date, ml) values ('00000000-0000-0000-0000-0000000000e2', '2026-12-08', 500) $$,
  '42501', null, 'I cannot log water for someone else');

select lives_ok($$ insert into public.nutrition_goals (user_id, goal, calories, protein_g, carbs_g, fat_g, method, water_ml)
                  values ('00000000-0000-0000-0000-0000000000e1', 'maintain', 2200, 120, 250, 70, 'custom', 2000) $$,
  'A water target can be saved with the other targets');
select throws_ok($$ update public.nutrition_goals set water_ml = 9000 $$, '23514', null, 'Water targets stay sensible');

select is(public.begin_food_scan('label'), 39, 'Reading a label uses the same daily allowance');

select pg_temp.act_as('e2');
select is((select count(*)::int from public.water_days), 0, 'Others cannot see my water');
update public.water_days set ml = 0;
reset role;
select is((select ml from public.water_days where user_id = '00000000-0000-0000-0000-0000000000e1'), 1000, 'Others cannot change my water');

set local role anon;
select throws_ok($$ select * from public.water_days $$, '42501', null, 'Signed-out callers have no access');

select * from finish();
rollback;
