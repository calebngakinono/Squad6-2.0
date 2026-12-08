-- destructive-ok: drops and re-adds the check constraint on nutrition_scans.kind to allow 'label'; no data is removed.
--
-- Nutrition extras (2026-12-08): water, an optional water target, and nutrition-label reading.
-- Water and weight are optional on the Nutrition tab and private like the rest of the diary.

-- 1. Water: one total per day, set by the person (the phone adds or removes a glass). Owner only.
create table public.water_days (
  user_id uuid not null references public.profiles (id) on delete cascade,
  local_date date not null,
  ml int not null check (ml between 0 and 10000),
  updated_at timestamptz not null default now(),
  primary key (user_id, local_date)
);
comment on table public.water_days is 'Water drunk per day, entered by the person. Owner only; never shared.';

alter table public.water_days enable row level security;
create policy "water_days: owner reads own" on public.water_days
  for select to authenticated using (user_id = (select auth.uid()));
create policy "water_days: owner inserts own" on public.water_days
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "water_days: owner updates own" on public.water_days
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "water_days: owner deletes own" on public.water_days
  for delete to authenticated using (user_id = (select auth.uid()));
revoke all on public.water_days from anon, authenticated;
grant select, insert, update, delete on public.water_days to authenticated;

-- 2. An optional daily water target, alongside the other targets.
alter table public.nutrition_goals
  add column water_ml int check (water_ml between 500 and 6000);

-- 3. Reading a nutrition label from a photo counts toward the same daily allowance as estimates.
alter table public.nutrition_scans drop constraint nutrition_scans_kind_check;
alter table public.nutrition_scans add constraint nutrition_scans_kind_check check (kind in ('photo', 'text', 'label'));

create or replace function public.begin_food_scan(kind text)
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
  if begin_food_scan.kind not in ('photo', 'text', 'label') then raise exception 'invalid_kind'; end if;
  -- One at a time per person, so two quick requests can't both slip under the limit.
  perform pg_advisory_xact_lock(hashtext('food_scan:' || me::text));
  select count(*) into used from public.nutrition_scans s
  where s.user_id = me and s.created_at > now() - interval '24 hours';
  if used >= 40 then raise exception 'scan_limit'; end if;
  insert into public.nutrition_scans (user_id, kind) values (me, begin_food_scan.kind);
  return 40 - used - 1;
end;
$$;
