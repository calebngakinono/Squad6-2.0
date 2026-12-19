-- Squad Six Nutrition subscription (v2 workstream 16, 2026-12-19). Built switched OFF: nobody can buy it yet and
-- nothing pretends a purchase happened. Going live needs App Store products, a RevenueCat project, the webhook
-- secret on the server and Caleb's sign-off; then an operator sets nutrition_settings.subscriptions_live.
--
-- - entitlements: whether someone has Squad Six Nutrition, written only by the RevenueCat webhook (through
--   apply_revenuecat_event, server key only). The owner can read their own. Nothing competitive reads it.
-- - revenuecat_events: every webhook event once (idempotent), for audit. No client access.
-- - nutrition_settings: one row. Whether subscriptions are live, the daily AI-scan allowances, the price text the
--   app shows, and whether sandbox purchases count (staging).
-- - begin_food_scan: the allowance now comes from the settings and the caller's entitlement. While subscriptions
--   are off everyone gets free_daily_scans (40, the same as before), so nothing changes today.

-- 1. Settings -------------------------------------------------------------------------------------------------

create table public.nutrition_settings (
  id boolean primary key default true check (id),
  subscriptions_live boolean not null default false,
  -- AI estimates a day (rolling 24 h) without and with Squad Six Nutrition. 0 for free means members only.
  free_daily_scans int not null default 40 check (free_daily_scans between 0 and 500),
  member_daily_scans int not null default 40 check (member_daily_scans between 1 and 500),
  -- Shown as written, e.g. '$4.99 a month'. Null: no price is shown. The store's price wins once purchases exist.
  price_label text check (char_length(price_label) between 1 and 40),
  -- Sandbox (test) purchases grant access only where this is on: staging and local, never production.
  accept_sandbox boolean not null default false,
  updated_at timestamptz not null default now()
);
comment on table public.nutrition_settings is
  'One row: Squad Six Nutrition switches and allowances. Changed by an operator with SQL; readable by everyone.';
insert into public.nutrition_settings (id) values (true);

alter table public.nutrition_settings enable row level security;
revoke all on public.nutrition_settings from anon, authenticated;
create policy nutrition_settings_read on public.nutrition_settings for select to anon, authenticated using (true);
grant select on public.nutrition_settings to anon, authenticated;

-- 2. Entitlements -----------------------------------------------------------------------------------------------

create table public.entitlements (
  user_id uuid not null references auth.users (id) on delete cascade,
  entitlement text not null check (entitlement in ('nutrition')),
  active boolean not null default false,
  -- Null only for a purchase that doesn't expire (none planned).
  expires_at timestamptz,
  will_renew boolean not null default true,
  product_id text check (char_length(product_id) <= 100),
  store text check (char_length(store) <= 40),
  environment text not null default 'PRODUCTION' check (environment in ('PRODUCTION', 'SANDBOX')),
  -- The newest webhook event applied, so an older one arriving late can't undo it.
  last_event_at timestamptz not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, entitlement)
);
comment on table public.entitlements is
  'Squad Six Nutrition access from the RevenueCat webhook. Owner reads; only apply_revenuecat_event writes. Never read by scoring, standings, challenges or awards.';

alter table public.entitlements enable row level security;
revoke all on public.entitlements from anon, authenticated;
create policy entitlements_owner_read on public.entitlements for select to authenticated using (user_id = (select auth.uid()));
grant select on public.entitlements to authenticated;

create table public.revenuecat_events (
  id text primary key check (char_length(id) between 1 and 100),
  type text not null,
  app_user_id text,
  event_at timestamptz,
  outcome text not null,
  payload jsonb not null,
  received_at timestamptz not null default now()
);
comment on table public.revenuecat_events is 'Every RevenueCat webhook event, once. Server only.';
alter table public.revenuecat_events enable row level security;
revoke all on public.revenuecat_events from anon, authenticated;
-- No policies and no grants: clients can't see or write it.

-- 3. Who has Nutrition --------------------------------------------------------------------------------------------

create function public.has_nutrition(who uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.entitlements e, public.nutrition_settings s
    where e.user_id = who and e.entitlement = 'nutrition' and e.active
      and (e.expires_at is null or e.expires_at > now())
      and (e.environment = 'PRODUCTION' or s.accept_sandbox)
  );
$$;
revoke all on function public.has_nutrition(uuid) from public, anon, authenticated;

-- What the app shows: whether it can be bought, whether I have it, and today's allowance.
create function public.nutrition_access()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  me uuid := (select auth.uid());
  s public.nutrition_settings;
  member boolean;
  used int;
  daily int;
begin
  if me is null then raise exception 'not_signed_in' using errcode = '42501'; end if;
  select * into s from public.nutrition_settings;
  member := public.has_nutrition(me);
  daily := case when s.subscriptions_live and member then s.member_daily_scans else s.free_daily_scans end;
  select count(*) into used from public.nutrition_scans n where n.user_id = me and n.created_at > now() - interval '24 hours';
  return jsonb_build_object(
    'subscriptions_live', s.subscriptions_live,
    'member', member,
    'expires_at', (select e.expires_at from public.entitlements e where e.user_id = me and e.entitlement = 'nutrition'),
    'will_renew', (select e.will_renew from public.entitlements e where e.user_id = me and e.entitlement = 'nutrition'),
    'daily_scans', daily,
    'scans_left', greatest(daily - used, 0),
    'price_label', case when s.subscriptions_live then s.price_label end
  );
end;
$$;
revoke all on function public.nutrition_access() from public, anon;
grant execute on function public.nutrition_access() to authenticated;

-- 4. The scan allowance follows the settings ----------------------------------------------------------------------

create or replace function public.begin_food_scan(kind text)
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := (select auth.uid());
  s public.nutrition_settings;
  allowed int;
  used int;
begin
  if me is null then raise exception 'not_signed_in'; end if;
  if begin_food_scan.kind not in ('photo', 'text', 'label') then raise exception 'invalid_kind'; end if;
  select * into s from public.nutrition_settings;
  allowed := case when s.subscriptions_live and public.has_nutrition(me) then s.member_daily_scans else s.free_daily_scans end;
  -- Subscriptions live and no free estimates: Nutrition members only.
  if allowed = 0 then raise exception 'nutrition_required'; end if;
  -- One at a time per person, so two quick requests can't both slip under the limit.
  perform pg_advisory_xact_lock(hashtext('food_scan:' || me::text));
  select count(*) into used from public.nutrition_scans n
  where n.user_id = me and n.created_at > now() - interval '24 hours';
  if used >= allowed then raise exception 'scan_limit'; end if;
  insert into public.nutrition_scans (user_id, kind) values (me, begin_food_scan.kind);
  return allowed - used - 1;
end;
$$;

-- 5. The webhook --------------------------------------------------------------------------------------------------

-- Applies one RevenueCat webhook event (the "event" object of its JSON). Called only by the website's webhook
-- route with the server key. Returns what happened: applied, duplicate, ignored (not about Nutrition, unknown
-- user, a test event) or stale (older than what's already applied).
create function public.apply_revenuecat_event(event jsonb)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  event_id text := event ->> 'id';
  kind text := event ->> 'type';
  at timestamptz := to_timestamp(coalesce((event ->> 'event_timestamp_ms')::bigint, 0) / 1000.0);
  expires timestamptz := to_timestamp(((event ->> 'expiration_at_ms')::bigint) / 1000.0);
  env text := upper(coalesce(event ->> 'environment', 'PRODUCTION'));
  about_nutrition boolean := coalesce(event -> 'entitlement_ids', '[]'::jsonb) ? 'nutrition'
                             or event ->> 'entitlement_id' = 'nutrition';
  who uuid;
  outcome text;
  current_at timestamptz;
  ids text[];
begin
  if event_id is null or kind is null then raise exception 'invalid_event'; end if;
  if exists (select 1 from public.revenuecat_events r where r.id = event_id) then return 'duplicate'; end if;
  if env not in ('PRODUCTION', 'SANDBOX') then env := 'PRODUCTION'; end if;

  -- The app identifies people to RevenueCat by their Squad Six user id; anything else isn't ours.
  begin
    who := (event ->> 'app_user_id')::uuid;
  exception when invalid_text_representation then
    who := null;
  end;
  if who is not null and not exists (select 1 from auth.users u where u.id = who) then who := null; end if;

  if kind = 'TRANSFER' then
    -- Access moves to the account the purchase now belongs to.
    select array_agg(x) into ids from jsonb_array_elements_text(coalesce(event -> 'transferred_from', '[]')) x;
    begin
      who := (event -> 'transferred_to' ->> 0)::uuid;
    exception when invalid_text_representation then
      who := null;
    end;
    if who is null or not exists (select 1 from auth.users u where u.id = who) then
      outcome := 'ignored';
    else
      insert into public.entitlements (user_id, entitlement, active, expires_at, will_renew, product_id, store, environment, last_event_at)
      select who, 'nutrition', e.active, e.expires_at, e.will_renew, e.product_id, e.store, e.environment, at
      from public.entitlements e
      where e.entitlement = 'nutrition' and e.user_id::text = any (coalesce(ids, '{}'))
      order by e.expires_at desc nulls first limit 1
      on conflict (user_id, entitlement) do update
        set active = excluded.active, expires_at = excluded.expires_at, will_renew = excluded.will_renew,
            product_id = excluded.product_id, store = excluded.store, environment = excluded.environment,
            last_event_at = excluded.last_event_at, updated_at = now();
      update public.entitlements e set active = false, updated_at = now(), last_event_at = at
      where e.entitlement = 'nutrition' and e.user_id::text = any (coalesce(ids, '{}')) and e.user_id <> who;
      outcome := 'applied';
    end if;
  elsif who is null or not about_nutrition or kind = 'TEST' then
    outcome := 'ignored';
  else
    select e.last_event_at into current_at from public.entitlements e where e.user_id = who and e.entitlement = 'nutrition';
    if current_at is not null and at < current_at then
      outcome := 'stale';
    elsif kind in ('INITIAL_PURCHASE', 'RENEWAL', 'PRODUCT_CHANGE', 'UNCANCELLATION', 'NON_RENEWING_PURCHASE',
                   'SUBSCRIPTION_EXTENDED', 'TEMPORARY_ENTITLEMENT_GRANT', 'CANCELLATION', 'BILLING_ISSUE',
                   'SUBSCRIPTION_PAUSED', 'EXPIRATION') then
      insert into public.entitlements as e (user_id, entitlement, active, expires_at, will_renew, product_id, store, environment, last_event_at)
      values (
        who, 'nutrition',
        -- Cancelled or a billing problem: access lasts until it expires. Expired: off.
        kind <> 'EXPIRATION' and (expires is null or expires > now()),
        expires,
        kind not in ('CANCELLATION', 'EXPIRATION', 'SUBSCRIPTION_PAUSED'),
        left(event ->> 'product_id', 100), left(event ->> 'store', 40), env, at
      )
      on conflict (user_id, entitlement) do update
        set active = excluded.active,
            expires_at = coalesce(excluded.expires_at, e.expires_at),
            will_renew = excluded.will_renew,
            product_id = coalesce(excluded.product_id, e.product_id),
            store = coalesce(excluded.store, e.store),
            environment = excluded.environment,
            last_event_at = excluded.last_event_at,
            updated_at = now();
      outcome := 'applied';
    else
      outcome := 'ignored';
    end if;
  end if;

  insert into public.revenuecat_events (id, type, app_user_id, event_at, outcome, payload)
  values (left(event_id, 100), kind, left(event ->> 'app_user_id', 100), at, outcome, event);
  return outcome;
end;
$$;
revoke all on function public.apply_revenuecat_event(jsonb) from public, anon, authenticated;
grant execute on function public.apply_revenuecat_event(jsonb) to service_role;
