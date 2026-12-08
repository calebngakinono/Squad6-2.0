-- destructive-ok: the only DELETE is inside save_meal, which replaces a meal's own items when its owner edits
-- the meal. This migration removes no existing data.
-- Nutrition (Caleb, 2026-12-08): a private food diary, personal targets, saved meals, weight entries, and a
-- reference food table (filled by the next migration from USDA FoodData Central).
--
-- Everything here is private to its owner. Nothing is shared with the squad or Social, and no points come
-- from these tables (a nutrition-consistency reward is a separate, unapproved proposal:
-- docs/nutrition-proposal.md). Meals are written only through save_meal / delete_meal, so every meal is
-- checked (plausible numbers, a photo only from the owner's own folder) and its log time is the server's.
-- Every item records where its numbers came from and whether they are an estimate (docs/data-integrity.md).
--
-- Additive: new tables, functions and a private Storage bucket. Nothing existing changes.

create extension if not exists pg_trgm with schema extensions;

-- 1. Targets ---------------------------------------------------------------------------------------

create table public.nutrition_goals (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  goal text not null check (goal in ('build_muscle', 'lose_fat', 'maintain', 'consistency')),
  -- 1,200 to 5,000 kcal: the app never suggests or accepts an extreme target.
  calories int not null check (calories between 1200 and 5000),
  protein_g int not null check (protein_g between 0 and 400),
  carbs_g int not null check (carbs_g between 0 and 800),
  fat_g int not null check (fat_g between 0 and 300),
  -- 'suggested' while the targets are the app's estimate from the details below; 'custom' once edited.
  method text not null check (method in ('suggested', 'custom')),
  -- Optional details for the suggestion (Mifflin-St Jeor). Private; never shown to anyone else.
  sex text check (sex in ('female', 'male')),
  birth_year int check (birth_year between 1900 and 2020),
  height_cm numeric(4, 1) check (height_cm between 100 and 250),
  weight_kg numeric(4, 1) check (weight_kg between 30 and 300),
  activity text check (activity in ('light', 'moderate', 'active', 'very_active')),
  updated_at timestamptz not null default now()
);
comment on table public.nutrition_goals is 'Personal calorie and macro targets (estimates, not medical advice). Owner only.';

alter table public.nutrition_goals enable row level security;
create policy "nutrition_goals: owner reads own" on public.nutrition_goals
  for select to authenticated using (user_id = (select auth.uid()));
create policy "nutrition_goals: owner inserts own" on public.nutrition_goals
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "nutrition_goals: owner updates own" on public.nutrition_goals
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on public.nutrition_goals from anon, authenticated;
grant select, insert, update on public.nutrition_goals to authenticated;

-- 2. The diary ------------------------------------------------------------------------------------

create table public.meals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  -- Made on the phone, so a save retried after a lost connection never makes a second meal.
  client_meal_id uuid not null,
  eaten_at timestamptz not null,
  -- The day in the athlete's own time zone, as the phone saw it (within a day of eaten_at).
  local_date date not null,
  slot text not null check (slot in ('breakfast', 'lunch', 'dinner', 'snack')),
  title text not null check (char_length(title) between 1 and 80),
  -- How it was logged.
  method text not null check (method in ('photo', 'barcode', 'search', 'describe', 'manual', 'saved')),
  photo_path text check (char_length(photo_path) <= 200),
  note text check (char_length(note) <= 280),
  -- Totals of the items, kept by save_meal.
  kcal numeric(6, 1) not null default 0,
  protein_g numeric(5, 1) not null default 0,
  carbs_g numeric(5, 1) not null default 0,
  fat_g numeric(5, 1) not null default 0,
  -- True when any item is an estimate (a photo or a description), so lists can say so.
  estimated boolean not null default false,
  -- Server times: when it was first logged and last changed.
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  unique (user_id, client_meal_id),
  check (local_date between (eaten_at at time zone 'UTC')::date - 1 and (eaten_at at time zone 'UTC')::date + 1)
);
comment on table public.meals is 'Food diary entries. Owner only; written through save_meal and delete_meal.';
create index meals_user_day on public.meals (user_id, local_date) where deleted_at is null;
create index meals_photo_path on public.meals (photo_path) where photo_path is not null;

create table public.meal_items (
  id uuid primary key default gen_random_uuid(),
  meal_id uuid not null references public.meals (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  position smallint not null check (position between 0 and 29),
  name text not null check (char_length(name) between 1 and 80),
  -- How much, as the person would say it ("1 cup", "2 slices") and in grams when known.
  amount text check (char_length(amount) <= 40),
  grams numeric(6, 1) check (grams > 0 and grams <= 5000),
  kcal numeric(6, 1) not null check (kcal between 0 and 5000),
  protein_g numeric(5, 1) not null check (protein_g between 0 and 500),
  carbs_g numeric(5, 1) not null check (carbs_g between 0 and 800),
  fat_g numeric(5, 1) not null check (fat_g between 0 and 500),
  -- Where the numbers came from: a reference food (USDA), a product (Open Food Facts), the photo or
  -- description estimate, a food label, or typed in by the person.
  source text not null check (source in ('usda', 'open_food_facts', 'estimate', 'label', 'manual')),
  source_ref text check (char_length(source_ref) <= 80),
  -- How sure the estimate is (photo and description items only).
  confidence text check (confidence in ('high', 'medium', 'low')),
  estimated boolean not null,
  unique (meal_id, position)
);
comment on table public.meal_items is 'The foods in a meal, each with its source. Owner only; written through save_meal.';
create index meal_items_meal on public.meal_items (meal_id);

alter table public.meals enable row level security;
alter table public.meal_items enable row level security;
create policy "meals: owner reads own" on public.meals
  for select to authenticated using (user_id = (select auth.uid()));
create policy "meal_items: owner reads own" on public.meal_items
  for select to authenticated using (user_id = (select auth.uid()));
revoke all on public.meals, public.meal_items from anon, authenticated;
grant select on public.meals, public.meal_items to authenticated;

-- 3. Saved meals and weight ----------------------------------------------------------------------

create table public.saved_meals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  -- The items, in the same shape save_meal takes. Up to 30; kept small.
  items jsonb not null check (jsonb_typeof(items) = 'array' and jsonb_array_length(items) between 1 and 30
                              and octet_length(items::text) <= 16384),
  use_count int not null default 0 check (use_count >= 0),
  last_used_at timestamptz,
  created_at timestamptz not null default now()
);
comment on table public.saved_meals is 'Meals and recipes saved to log again. Owner only.';
create index saved_meals_user on public.saved_meals (user_id);

alter table public.saved_meals enable row level security;
create policy "saved_meals: owner reads own" on public.saved_meals
  for select to authenticated using (user_id = (select auth.uid()));
create policy "saved_meals: owner inserts own" on public.saved_meals
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "saved_meals: owner updates own" on public.saved_meals
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "saved_meals: owner deletes own" on public.saved_meals
  for delete to authenticated using (user_id = (select auth.uid()));
revoke all on public.saved_meals from anon, authenticated;
grant select, insert, update, delete on public.saved_meals to authenticated;

create table public.weight_entries (
  user_id uuid not null references public.profiles (id) on delete cascade,
  local_date date not null,
  weight_kg numeric(4, 1) not null check (weight_kg between 30 and 300),
  created_at timestamptz not null default now(),
  primary key (user_id, local_date)
);
comment on table public.weight_entries is 'Body weight, at most one entry a day, entered by the person. Owner only.';

alter table public.weight_entries enable row level security;
create policy "weight_entries: owner reads own" on public.weight_entries
  for select to authenticated using (user_id = (select auth.uid()));
create policy "weight_entries: owner inserts own" on public.weight_entries
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "weight_entries: owner updates own" on public.weight_entries
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "weight_entries: owner deletes own" on public.weight_entries
  for delete to authenticated using (user_id = (select auth.uid()));
revoke all on public.weight_entries from anon, authenticated;
grant select, insert, update, delete on public.weight_entries to authenticated;

-- 4. Reference foods ------------------------------------------------------------------------------

create table public.foods (
  id bigint generated always as identity primary key,
  source text not null check (source in ('usda_foundation', 'usda_sr_legacy', 'usda_fndds')),
  source_id text not null,
  name text not null check (char_length(name) between 1 and 200),
  category text check (char_length(category) <= 120),
  kcal_100g numeric(6, 1) not null check (kcal_100g between 0 and 950),
  protein_100g numeric(5, 1) not null check (protein_100g between 0 and 100),
  carbs_100g numeric(5, 1) not null check (carbs_100g between 0 and 100),
  fat_100g numeric(5, 1) not null check (fat_100g between 0 and 100),
  fiber_100g numeric(5, 1) check (fiber_100g between 0 and 100),
  portions jsonb not null default '[]'::jsonb check (jsonb_typeof(portions) = 'array'),
  unique (source, source_id)
);
comment on table public.foods is 'Reference foods from USDA FoodData Central (public domain). Read-only for everyone signed in.';
create index foods_name_trgm on public.foods using gin (name extensions.gin_trgm_ops);

alter table public.foods enable row level security;
create policy "foods: signed-in users read" on public.foods for select to authenticated using (true);
revoke all on public.foods from anon, authenticated;
grant select on public.foods to authenticated;

-- Foods matching a search, best first: every word of the search in the name (any order), names that start
-- with it first, then the closest match, then the shorter name. Typos still find something through word
-- similarity. The source is returned so the app can show it.
create function public.search_foods(q text, max_rows int default 25)
returns setof public.foods
language sql
stable
set search_path = ''
as $$
  with term as (
    select lower(trim(q)) as t, array_remove(regexp_split_to_array(lower(trim(q)), '[\s,]+'), '') as words
  )
  select f.*
  from public.foods f, term
  where char_length(term.t) >= 2
    and ((select bool_and(lower(f.name) like '%' || w || '%') from unnest(term.words) w)
         or extensions.word_similarity(term.t, lower(f.name)) > 0.6)
  order by (lower(f.name) like term.t || '%') desc,
           (select bool_and(lower(f.name) like '%' || w || '%') from unnest(term.words) w) desc,
           extensions.word_similarity(term.t, lower(f.name)) desc,
           char_length(f.name)
  limit least(greatest(max_rows, 1), 50);
$$;
revoke all on function public.search_foods(text, int) from public, anon;
grant execute on function public.search_foods(text, int) to authenticated;

-- 5. Saving and deleting meals ---------------------------------------------------------------------

-- Saves a meal and its items in one go (new, or an edit of one of mine with the same client id). Totals are
-- summed here. Errors (P0001): invalid_meal (a missing or out-of-range value), invalid_item, implausible_item, photo_not_mine, meal_not_found.
create function public.save_meal(meal jsonb)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := (select auth.uid());
  m_id uuid;
  item jsonb;
  pos int := 0;
  kcal numeric; p numeric; c numeric; f numeric; g numeric;
  photo text := nullif(meal->>'photo_path', '');
begin
  if me is null then raise exception 'not_signed_in'; end if;
  if jsonb_typeof(meal) <> 'object' or jsonb_typeof(meal->'items') <> 'array'
     or jsonb_array_length(meal->'items') not between 1 and 30 then
    raise exception 'invalid_meal';
  end if;
  -- A photo must be one of mine, in the meal photo bucket's folder named after me.
  if photo is not null and split_part(photo, '/', 1) <> me::text then
    raise exception 'photo_not_mine';
  end if;

  -- An edit keeps the meal's id and first log time; a new client id makes a new meal.
  insert into public.meals as x (user_id, client_meal_id, eaten_at, local_date, slot, title, method, photo_path, note)
  values (me, (meal->>'client_meal_id')::uuid, (meal->>'eaten_at')::timestamptz, (meal->>'local_date')::date,
          meal->>'slot', meal->>'title', meal->>'method', photo, nullif(meal->>'note', ''))
  on conflict (user_id, client_meal_id) do update
    set eaten_at = excluded.eaten_at, local_date = excluded.local_date, slot = excluded.slot,
        title = excluded.title, photo_path = excluded.photo_path, note = excluded.note,
        updated_at = now(), deleted_at = null
    where x.user_id = me
  returning x.id into m_id;
  if m_id is null then raise exception 'meal_not_found'; end if;

  delete from public.meal_items where meal_id = m_id;
  for item in select * from jsonb_array_elements(meal->'items') loop
    if jsonb_typeof(item) <> 'object' then raise exception 'invalid_item'; end if;
    kcal := (item->>'kcal')::numeric; p := (item->>'protein_g')::numeric;
    c := (item->>'carbs_g')::numeric; f := (item->>'fat_g')::numeric; g := (item->>'grams')::numeric;
    -- Numbers that can't be food: macros worth far more energy than the calories, or more than 9.5 kcal a gram.
    if p * 4 + c * 4 + f * 9 > kcal * 1.3 + 25 or (g is not null and kcal > g * 9.5 + 5) then
      raise exception 'implausible_item';
    end if;
    insert into public.meal_items (meal_id, user_id, position, name, amount, grams, kcal, protein_g, carbs_g, fat_g,
                                   source, source_ref, confidence, estimated)
    values (m_id, me, pos, item->>'name', nullif(item->>'amount', ''), g, kcal, p, c, f,
            item->>'source', nullif(item->>'source_ref', ''), nullif(item->>'confidence', ''),
            coalesce((item->>'estimated')::boolean, item->>'source' = 'estimate'));
    pos := pos + 1;
  end loop;

  update public.meals x set
    kcal = s.kcal, protein_g = s.p, carbs_g = s.c, fat_g = s.f, estimated = s.est
  from (select coalesce(sum(i.kcal), 0) as kcal, coalesce(sum(i.protein_g), 0) as p, coalesce(sum(i.carbs_g), 0) as c,
               coalesce(sum(i.fat_g), 0) as f, coalesce(bool_or(i.estimated), false) as est
        from public.meal_items i where i.meal_id = m_id) s
  where x.id = m_id;
  return m_id;
exception
  when check_violation or not_null_violation or invalid_text_representation or invalid_datetime_format
       or datetime_field_overflow or numeric_value_out_of_range then
    raise exception 'invalid_meal';
end;
$$;
revoke all on function public.save_meal(jsonb) from public, anon;
grant execute on function public.save_meal(jsonb) to authenticated;

-- Removes one of my meals from the diary (kept, hidden, so a sync from another phone can't bring it back).
create function public.delete_meal(meal_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.meals set deleted_at = now(), updated_at = now()
  where id = delete_meal.meal_id and user_id = (select auth.uid()) and deleted_at is null;
  if not found then raise exception 'meal_not_found'; end if;
end;
$$;
revoke all on function public.delete_meal(uuid) from public, anon;
grant execute on function public.delete_meal(uuid) to authenticated;

-- 6. Meal photos ----------------------------------------------------------------------------------

-- meal-photos/<my user id>/<random>.jpg. Only the owner can upload, read or delete; never shared. The phone
-- re-encodes every photo and strips its metadata (GPS location included) before upload.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('meal-photos', 'meal-photos', false, 5242880, array['image/jpeg'])
on conflict (id) do nothing;

create policy "meal-photos: owner uploads to own folder"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'meal-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "meal-photos: owner reads own files"
  on storage.objects for select to authenticated
  using (bucket_id = 'meal-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "meal-photos: owner deletes own files"
  on storage.objects for delete to authenticated
  using (bucket_id = 'meal-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- 7. Scan allowance ---------------------------------------------------------------------------------

-- Each photo or description sent for an estimate (the website's /api/food-scan, which calls a paid AI model)
-- is counted here first, so one account can't run up the bill: 40 in any 24 hours. Kept for 30 days of
-- usage reports; the owner can see their own.
create table public.nutrition_scans (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('photo', 'text')),
  created_at timestamptz not null default now()
);
comment on table public.nutrition_scans is 'One row per food estimate requested, for the daily allowance. Written only by begin_food_scan.';
create index nutrition_scans_user_time on public.nutrition_scans (user_id, created_at);

alter table public.nutrition_scans enable row level security;
create policy "nutrition_scans: owner reads own" on public.nutrition_scans
  for select to authenticated using (user_id = (select auth.uid()));
revoke all on public.nutrition_scans from anon, authenticated;
grant select on public.nutrition_scans to authenticated;

-- Counts one estimate against my allowance and returns how many are left today. Errors (P0001):
-- not_signed_in, invalid_kind, scan_limit (40 in the last 24 hours).
create function public.begin_food_scan(kind text)
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := (select auth.uid());
  used int;
begin
  if me is null then raise exception 'not_signed_in'; end if;
  if begin_food_scan.kind not in ('photo', 'text') then raise exception 'invalid_kind'; end if;
  -- One at a time per person, so two quick requests can't both slip under the limit.
  perform pg_advisory_xact_lock(hashtext('food_scan:' || me::text));
  select count(*) into used from public.nutrition_scans s
  where s.user_id = me and s.created_at > now() - interval '24 hours';
  if used >= 40 then raise exception 'scan_limit'; end if;
  insert into public.nutrition_scans (user_id, kind) values (me, begin_food_scan.kind);
  return 40 - used - 1;
end;
$$;
revoke all on function public.begin_food_scan(text) from public, anon;
grant execute on function public.begin_food_scan(text) to authenticated;
