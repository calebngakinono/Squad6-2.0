begin;
select plan(14);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'a@example.com'),
  ('00000000-0000-0000-0000-00000000000b', 'b@example.com');
update public.profile_private set home_timezone = 'America/Denver'
  where user_id in ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000b');

create temp table ctx (k text primary key, v text);
grant all on ctx to authenticated;
create function pg_temp.get(key text) returns text language sql as $$ select v from ctx where k = key $$;
create function pg_temp.act_as(c text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-00000000000' || c)::text, true);
$$;
grant execute on function pg_temp.get(text), pg_temp.act_as(text) to authenticated, anon;

set local role authenticated;
select pg_temp.act_as('a');
insert into ctx select 'w', (public.start_workout(gen_random_uuid(), 'strength', now() - interval '20 minutes')).id;

-- Timed sets ---------------------------------------------------------------------------------------
insert into ctx select 'plank', (public.log_strength_set(pg_temp.get('w')::uuid, gen_random_uuid(), 'Plank', null, null, now() - interval '10 minutes', 45)).id;
select is((select duration_s || '/' || coalesce(reps::text, 'none') from public.strength_sets where id = pg_temp.get('plank')::uuid),
  '45/none', 'a timed set records seconds and no reps');
select throws_ok(format($$select public.log_strength_set(%L, gen_random_uuid(), 'Plank', null)$$, pg_temp.get('w')), '23514', null,
  'a set needs reps or a duration');
select throws_ok(format($$select public.log_strength_set(%L, gen_random_uuid(), 'Plank', 10, null, null, 30)$$, pg_temp.get('w')), '23514', null,
  'a set cannot have both reps and a duration');
select throws_ok(format($$select public.log_strength_set(%L, gen_random_uuid(), 'Plank', null, null, null, 4000)$$, pg_temp.get('w')), '23514', null,
  'a duration is at most an hour');
-- Apps built before this change call without duration_s.
select is((public.log_strength_set(pg_temp.get('w')::uuid, gen_random_uuid(), 'Squat', 8, 60)).reps, 8,
  'a set with reps still works without the new argument');

-- Correcting a set ---------------------------------------------------------------------------------
insert into ctx select 'bench', (public.log_strength_set(pg_temp.get('w')::uuid, gen_random_uuid(), 'Bench', 10, 60, now() - interval '5 minutes')).id;
insert into ctx select 'bench_at', effective_at::text from public.strength_sets where id = pg_temp.get('bench')::uuid;
select is((public.update_strength_set(pg_temp.get('w')::uuid, pg_temp.get('bench')::uuid, ' Bench press ', 8, 62.5)).weight_kg, 62.5::numeric,
  'a set can be corrected while the workout is open');
select is((select exercise || '/' || reps from public.strength_sets where id = pg_temp.get('bench')::uuid), 'Bench press/8',
  'the correction is saved (trimmed)');
select is((select effective_at::text from public.strength_sets where id = pg_temp.get('bench')::uuid), pg_temp.get('bench_at'),
  'a correction keeps the time the set was logged');
select throws_ok(format($$select public.update_strength_set(%L, %L, 'Bench', 500)$$, pg_temp.get('w'), pg_temp.get('bench')), '23514', null,
  'corrections follow the same limits');

-- Another athlete cannot correct it.
select pg_temp.act_as('b');
select throws_ok(format($$select public.update_strength_set(%L, %L, 'Bench', 1)$$, pg_temp.get('w'), pg_temp.get('bench')), 'P0001',
  'set_window_closed', 'others cannot correct the set');
select pg_temp.act_as('a');

-- Removed sets and finished workouts can't be corrected.
select public.delete_strength_set(pg_temp.get('w')::uuid, pg_temp.get('plank')::uuid);
select throws_ok(format($$select public.update_strength_set(%L, %L, 'Plank', null, null, 60)$$, pg_temp.get('w'), pg_temp.get('plank')), 'P0001',
  'set_window_closed', 'a removed set cannot be corrected');
select public.finish_workout(pg_temp.get('w')::uuid, 1, gen_random_uuid());
select throws_ok(format($$select public.update_strength_set(%L, %L, 'Bench', 12)$$, pg_temp.get('w'), pg_temp.get('bench')), 'P0001',
  'set_window_closed', 'sets cannot be corrected after finishing');

-- Clients still cannot write the table directly.
select throws_ok(format($$update public.strength_sets set reps = 99 where id = %L$$, pg_temp.get('bench')), '42501', null,
  'clients cannot edit sets directly');

insert into ctx select 'anon_sql', format($$select public.update_strength_set(%L, %L, 'Bench', 1)$$, pg_temp.get('w'), pg_temp.get('bench'));
create function pg_temp.anon_sql() returns text language sql as $$ select v from ctx where k = 'anon_sql' $$;
select set_config('test.anon_sql', pg_temp.anon_sql(), true);
set local role anon;
select throws_ok(current_setting('test.anon_sql'), '42501', null, 'anonymous visitors cannot correct sets');

select * from finish();
rollback;
