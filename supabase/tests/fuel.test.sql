begin;
select plan(9);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000f1', 'f1@example.com'),
  ('00000000-0000-0000-0000-0000000000f2', 'f2@example.com');

-- A meal for a user on a day at an hour (UTC), logged at `logged` (default: straight away), with one food
-- unless `with_item` is false.
create function pg_temp.meal(who text, d date, hour int, logged timestamptz default null, with_item boolean default true, deleted boolean default false)
returns void language plpgsql as $$
declare mid uuid;
begin
  insert into public.meals (user_id, client_meal_id, eaten_at, local_date, slot, title, method, created_at, deleted_at)
  values (('00000000-0000-0000-0000-0000000000' || who)::uuid, gen_random_uuid(), d + make_interval(hours => hour),
          d, 'lunch', 'Meal', 'manual', coalesce(logged, d + make_interval(hours => hour)), case when deleted then now() end)
  returning id into mid;
  if with_item then
    insert into public.meal_items (meal_id, user_id, position, name, amount, grams, kcal, protein_g, carbs_g, fat_g, source, estimated)
    values (mid, ('00000000-0000-0000-0000-0000000000' || who)::uuid, 0, 'Rice', null, 100, 130, 2.7, 28, 0.3, 'usda', false);
  end if;
end $$;

create function pg_temp.act_as(who text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-0000000000' || who)::text, true);
$$;
grant execute on function pg_temp.act_as(text) to authenticated, anon;

-- Week of Monday 2026-11-30.
select pg_temp.meal('f1', '2026-11-30', 8);  select pg_temp.meal('f1', '2026-11-30', 12);   -- counts
select pg_temp.meal('f1', '2026-12-01', 8);  select pg_temp.meal('f1', '2026-12-01', 9);    -- only 1 h apart
select pg_temp.meal('f1', '2026-12-02', 8);                                                   -- one meal
select pg_temp.meal('f1', '2026-12-03', 8, '2026-12-06 10:00Z');
select pg_temp.meal('f1', '2026-12-03', 13, '2026-12-06 10:00Z');                             -- filled in 3 days later
select pg_temp.meal('f1', '2026-12-04', 8);  select pg_temp.meal('f1', '2026-12-04', 11, null, true, true); -- one deleted
select pg_temp.meal('f1', '2026-12-05', 8);  select pg_temp.meal('f1', '2026-12-05', 9, null, false);
select pg_temp.meal('f1', '2026-12-05', 14);                                                  -- counts (the empty one doesn't matter)
select pg_temp.meal('f1', '2026-12-06', 8, '2026-12-07 20:00Z');
select pg_temp.meal('f1', '2026-12-06', 18, '2026-12-07 20:00Z');                             -- logged the next day: counts
-- Week of Monday 2026-12-07: all seven days count, capped at five.
select pg_temp.meal('f1', d::date, 8), pg_temp.meal('f1', d::date, 19)
from generate_series('2026-12-07'::date, '2026-12-13'::date, interval '1 day') d;
-- Someone else's meals.
select pg_temp.meal('f2', '2026-11-30', 8);  select pg_temp.meal('f2', '2026-11-30', 15);

set local role authenticated;
select pg_temp.act_as('f1');

select results_eq($$ select week_start, days, xp from public.my_fuel(2026) $$,
  $$ values ('2026-11-30'::date, 3, 30), ('2026-12-07'::date, 5, 50) $$,
  'Only days with 2 meals 2 h apart, logged by the next day, count; 10 XP each, at most 5 days a week');

select is((select count(*)::int from public.my_fuel(2025)), 0, 'Another season has nothing');

select pg_temp.act_as('f2');
select results_eq($$ select week_start, days, xp from public.my_fuel(2026) $$,
  $$ values ('2026-11-30'::date, 1, 10) $$, 'Each person sees only their own Fuel');

-- Deleting a meal takes the day away at once (nothing stored to adjust).
reset role;
update public.meals set deleted_at = now()
where user_id = '00000000-0000-0000-0000-0000000000f2' and local_date = '2026-11-30' and extract(hour from eaten_at) = 15;
set local role authenticated;
select pg_temp.act_as('f2');
select is((select count(*)::int from public.my_fuel(2026)), 0, 'A deleted meal withdraws the day');

-- Nothing competitive changes.
reset role;
select is((select count(*)::int from public.points_ledger where user_id in ('00000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-0000000000f2')),
  0, 'Fuel never writes points');
select ok(not exists (select 1 from information_schema.tables where table_schema = 'public' and table_name ilike '%fuel%'),
  'Fuel keeps no table of its own');

set local role anon;
select throws_ok($$ select * from public.my_fuel(2026) $$, '42501', null, 'Signed-out callers cannot read Fuel');

set local role authenticated;
select set_config('request.jwt.claims', '', true);
select throws_ok($$ select * from public.my_fuel(2026) $$, null, null, 'A caller with no account gets an error, not data');

select ok(has_function_privilege('authenticated', 'public.my_fuel(int)', 'execute'), 'Signed-in people can read their Fuel');

select * from finish();
rollback;
