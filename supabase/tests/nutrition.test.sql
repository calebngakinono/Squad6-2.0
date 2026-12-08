begin;
select plan(37);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'a@example.com'),
  ('00000000-0000-0000-0000-00000000000b', 'b@example.com');

create function pg_temp.act_as(c text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-00000000000' || c)::text, true);
$$;
grant execute on function pg_temp.act_as(text) to authenticated, anon;

-- A meal payload with the given client id, title and items.
create function pg_temp.meal(client text, title text, items jsonb, photo text default null) returns jsonb language sql as $$
  select jsonb_build_object('client_meal_id', client, 'eaten_at', '2026-12-08T12:30:00Z', 'local_date', '2026-12-08',
                            'slot', 'lunch', 'title', title, 'method', 'manual', 'photo_path', photo, 'items', items);
$$;
grant execute on function pg_temp.meal(text, text, jsonb, text) to authenticated;

select ok((select bool_and(relrowsecurity) from pg_class
           where oid in ('public.nutrition_goals'::regclass, 'public.meals'::regclass, 'public.meal_items'::regclass,
                         'public.saved_meals'::regclass, 'public.weight_entries'::regclass, 'public.foods'::regclass)),
  'RLS is on for every nutrition table');

insert into public.foods (source, source_id, name, kcal_100g, protein_100g, carbs_100g, fat_100g, portions)
values ('usda_sr_legacy', '1', 'Banana, raw', 89, 1.1, 22.8, 0.3, '[{"label":"1 medium","grams":118}]'),
       ('usda_fndds', '2', 'Rice, white, cooked', 130, 2.7, 28.2, 0.3, '[]');

set local role authenticated;
select pg_temp.act_as('a');

-- Targets: mine to set, within sensible limits.
select lives_ok($$insert into public.nutrition_goals (user_id, goal, calories, protein_g, carbs_g, fat_g, method)
                  values ('00000000-0000-0000-0000-00000000000a', 'build_muscle', 2600, 160, 300, 80, 'suggested')$$,
  'the owner can set targets');
select throws_ok($$update public.nutrition_goals set calories = 900$$, '23514', null, 'no target below 1,200 kcal');
select throws_ok($$insert into public.nutrition_goals (user_id, goal, calories, protein_g, carbs_g, fat_g, method)
                   values ('00000000-0000-0000-0000-00000000000b', 'maintain', 2000, 100, 200, 70, 'custom')$$,
  '42501', null, 'cannot set targets for someone else');

-- Saving a meal sums its items and keeps where each number came from.
select lives_ok($$select public.save_meal(pg_temp.meal('10000000-0000-0000-0000-000000000001', 'Lunch bowl', '[
    {"name":"Rice, white, cooked","amount":"1 cup","grams":158,"kcal":205.4,"protein_g":4.3,"carbs_g":44.6,"fat_g":0.5,"source":"usda","source_ref":"usda_fndds:2"},
    {"name":"Chicken","grams":120,"kcal":198,"protein_g":37,"carbs_g":0,"fat_g":4.3,"source":"estimate","confidence":"medium"}
  ]'))$$, 'the owner can save a meal');
select is((select kcal from public.meals where title = 'Lunch bowl'), 403.4, 'totals are summed on the server');
select ok((select estimated from public.meals where title = 'Lunch bowl'), 'a meal with an estimated item is marked estimated');
select is((select count(*) from public.meal_items i join public.meals m on m.id = i.meal_id where m.title = 'Lunch bowl'),
  2::bigint, 'both items are stored');
select is((select estimated from public.meal_items where name = 'Chicken'), true, 'an estimate item is marked as an estimate');

-- Saving again with the same client id edits the meal (no duplicate); a retry is harmless.
select lives_ok($$select public.save_meal(pg_temp.meal('10000000-0000-0000-0000-000000000001', 'Lunch bowl', '[
    {"name":"Rice, white, cooked","amount":"1 cup","grams":158,"kcal":205.4,"protein_g":4.3,"carbs_g":44.6,"fat_g":0.5,"source":"usda"}
  ]'))$$, 'an edit saves');
select is((select count(*) from public.meals), 1::bigint, 'still one meal');
select is((select kcal from public.meals), 205.4, 'the edit replaced the items');

-- Numbers that can't be food are refused.
select throws_ok($$select public.save_meal(pg_temp.meal('10000000-0000-0000-0000-000000000002', 'Odd', '[
    {"name":"Popcorn","kcal":8000,"protein_g":0,"carbs_g":0,"fat_g":0,"source":"estimate"}]'))$$,
  'P0001', 'invalid_meal', 'calories beyond the limits are refused');
select throws_ok($$select public.save_meal(pg_temp.meal('10000000-0000-0000-0000-000000000002', 'Odd', '[
    {"name":"Popcorn","grams":30,"kcal":900,"protein_g":0,"carbs_g":0,"fat_g":0,"source":"estimate"}]'))$$,
  'P0001', 'implausible_item', 'more than 9.5 kcal a gram is refused');
select throws_ok($$select public.save_meal(pg_temp.meal('10000000-0000-0000-0000-000000000002', 'Odd', '[
    {"name":"Steak","kcal":100,"protein_g":80,"carbs_g":0,"fat_g":20,"source":"manual"}]'))$$,
  'P0001', 'implausible_item', 'macros worth far more than the calories are refused');
select throws_ok($$select public.save_meal(pg_temp.meal('10000000-0000-0000-0000-000000000002', 'Odd', '[]'))$$,
  'P0001', 'invalid_meal', 'a meal needs at least one item');
select throws_ok($$select public.save_meal(pg_temp.meal('10000000-0000-0000-0000-000000000002', 'Odd', '[
    {"name":"Apple","kcal":52,"protein_g":0.3,"carbs_g":14,"fat_g":0.2,"source":"guess"}]'))$$,
  'P0001', 'invalid_meal', 'an unknown source is refused');
select throws_ok($$select public.save_meal(pg_temp.meal('10000000-0000-0000-0000-000000000002', 'Photo', '[
    {"name":"Apple","kcal":52,"protein_g":0.3,"carbs_g":14,"fat_g":0.2,"source":"manual"}]',
    '00000000-0000-0000-0000-00000000000b/x.jpg'))$$,
  'P0001', 'photo_not_mine', 'a meal cannot point at someone else''s photo');

-- The diary is written only through the functions.
select throws_ok($$insert into public.meals (user_id, client_meal_id, eaten_at, local_date, slot, title, method)
                   values ('00000000-0000-0000-0000-00000000000a', gen_random_uuid(), now(), current_date, 'snack', 'x', 'manual')$$,
  '42501', null, 'meals are not inserted directly');
select throws_ok($$update public.meals set kcal = 1$$, '42501', null, 'meal totals cannot be edited directly');

-- Saved meals and weight are mine to manage.
select lives_ok($$insert into public.saved_meals (user_id, name, items) values ('00000000-0000-0000-0000-00000000000a', 'Usual breakfast',
                  '[{"name":"Oats","kcal":150,"protein_g":5,"carbs_g":27,"fat_g":3,"source":"usda"}]')$$, 'the owner can save a meal to reuse');
select lives_ok($$insert into public.weight_entries (user_id, local_date, weight_kg) values ('00000000-0000-0000-0000-00000000000a', '2026-12-08', 81.4)$$,
  'the owner can log their weight');

-- Reference foods: everyone signed in can search; nobody can change them.
select is((select name from public.search_foods('banana') limit 1), 'Banana, raw', 'search finds a food by name');
select throws_ok($$insert into public.foods (source, source_id, name, kcal_100g, protein_100g, carbs_100g, fat_100g) values ('usda_fndds', '9', 'x', 1, 0, 0, 0)$$,
  '42501', null, 'reference foods are read-only');

-- Someone else sees none of it and cannot change or delete it.
select pg_temp.act_as('b');
select is((select count(*) from public.meals) + (select count(*) from public.meal_items) + (select count(*) from public.nutrition_goals)
          + (select count(*) from public.saved_meals) + (select count(*) from public.weight_entries), 0::bigint,
  'another athlete sees no meals, items, targets, saved meals or weight');
select throws_ok($$select public.delete_meal((select id from public.meals limit 1))$$, 'P0001', 'meal_not_found',
  'another athlete cannot delete my meal');
select lives_ok($$select public.save_meal(pg_temp.meal('10000000-0000-0000-0000-000000000001', 'Takeover', '[
    {"name":"Apple","kcal":52,"protein_g":0.3,"carbs_g":14,"fat_g":0.2,"source":"manual"}]'))$$,
  'reusing my client id makes b their own meal, not an edit of mine');
select pg_temp.act_as('a');
select is((select title from public.meals), 'Lunch bowl', 'my meal is unchanged');

-- Deleting hides the meal.
select lives_ok($$select public.delete_meal((select id from public.meals limit 1))$$, 'the owner can delete a meal');
select isnt((select deleted_at from public.meals), null, 'it is marked deleted');

-- The scan allowance: 40 estimates in 24 hours, counted on the server.
select is(public.begin_food_scan('photo'), 39, 'a scan is counted and the rest reported');
select throws_ok($$select public.begin_food_scan('video')$$, 'P0001', 'invalid_kind', 'only photo or text scans');
reset role;
insert into public.nutrition_scans (user_id, kind)
  select '00000000-0000-0000-0000-00000000000a', 'text' from generate_series(1, 39);
set local role authenticated;
select pg_temp.act_as('a');
select throws_ok($$select public.begin_food_scan('text')$$, 'P0001', 'scan_limit', 'the 41st scan in a day is refused');
select throws_ok($$insert into public.nutrition_scans (user_id, kind) values ('00000000-0000-0000-0000-00000000000a', 'photo')$$,
  '42501', null, 'scans are counted only by the function');

reset role;
set local role anon;
select throws_ok($$select * from public.meals$$, '42501', null, 'signed out: no access to meals');
select throws_ok($$select public.search_foods('rice')$$, '42501', null, 'signed out: no food search');

-- Deleting the account removes everything.
set local role authenticated;
select pg_temp.act_as('a');
select public.delete_my_account();
reset role;
select is((select count(*) from public.meals where user_id = '00000000-0000-0000-0000-00000000000a')
          + (select count(*) from public.nutrition_goals where user_id = '00000000-0000-0000-0000-00000000000a')
          + (select count(*) from public.weight_entries where user_id = '00000000-0000-0000-0000-00000000000a'),
  0::bigint, 'delete_my_account() removes meals, targets and weight');

select * from finish();
rollback;
