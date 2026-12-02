-- Strength preferences saved to the account (Caleb, 2026-12-02), so a new phone or a reinstall keeps them:
-- equipment, experience, weight unit, the strength setup (weekly plan or usual focus) and which plan session
-- was last started. The phone keeps its own copy and works offline; this row is the copy on the account.
-- Preferences only: no points, scores or verification here, so the owner writes the row directly.
-- Additive: a new table, nothing existing changes.

create table public.strength_prefs (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  -- The app's preferences object, validated by the app when read back. Kept small.
  prefs jsonb not null check (jsonb_typeof(prefs) = 'object' and octet_length(prefs::text) <= 4096),
  -- When the preferences were last changed (set by the phone that changed them), so the newer copy wins.
  updated_at timestamptz not null default now()
);
comment on table public.strength_prefs is 'Strength screen preferences, one row per athlete. Owner reads and writes.';

alter table public.strength_prefs enable row level security;
create policy "strength_prefs: owner reads own" on public.strength_prefs
  for select to authenticated using (user_id = (select auth.uid()));
create policy "strength_prefs: owner inserts own" on public.strength_prefs
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "strength_prefs: owner updates own" on public.strength_prefs
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

revoke all on public.strength_prefs from anon, authenticated;
grant select, insert, update on public.strength_prefs to authenticated;
