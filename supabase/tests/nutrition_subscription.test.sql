begin;
select plan(26);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000016a1', 'n16a@example.com'),
  ('00000000-0000-0000-0000-0000000016b1', 'n16b@example.com'),
  ('00000000-0000-0000-0000-0000000016c1', 'n16c@example.com');

create temp table ev (n int, body jsonb);
grant select on ev to service_role, authenticated;
insert into ev values
  (1, jsonb_build_object('id', 'e1', 'type', 'INITIAL_PURCHASE', 'app_user_id', '00000000-0000-0000-0000-0000000016a1',
     'entitlement_ids', jsonb_build_array('nutrition'), 'product_id', 'nutrition_monthly', 'store', 'APP_STORE', 'environment', 'PRODUCTION',
     'event_timestamp_ms', (extract(epoch from now() - interval '1 hour') * 1000)::bigint,
     'expiration_at_ms', (extract(epoch from now() + interval '30 days') * 1000)::bigint)),
  (2, jsonb_build_object('id', 'e2', 'type', 'CANCELLATION', 'app_user_id', '00000000-0000-0000-0000-0000000016a1',
     'entitlement_ids', jsonb_build_array('nutrition'), 'environment', 'PRODUCTION',
     'event_timestamp_ms', (extract(epoch from now() - interval '30 minutes') * 1000)::bigint,
     'expiration_at_ms', (extract(epoch from now() + interval '30 days') * 1000)::bigint)),
  (3, jsonb_build_object('id', 'e3', 'type', 'RENEWAL', 'app_user_id', '00000000-0000-0000-0000-0000000016a1',
     'entitlement_ids', jsonb_build_array('nutrition'), 'environment', 'PRODUCTION',
     'event_timestamp_ms', (extract(epoch from now() - interval '2 hours') * 1000)::bigint,
     'expiration_at_ms', (extract(epoch from now() + interval '60 days') * 1000)::bigint)),
  (4, jsonb_build_object('id', 'e4', 'type', 'EXPIRATION', 'app_user_id', '00000000-0000-0000-0000-0000000016a1',
     'entitlement_ids', jsonb_build_array('nutrition'), 'environment', 'PRODUCTION',
     'event_timestamp_ms', (extract(epoch from now()) * 1000)::bigint,
     'expiration_at_ms', (extract(epoch from now()) * 1000)::bigint)),
  (5, jsonb_build_object('id', 'e5', 'type', 'INITIAL_PURCHASE', 'app_user_id', 'not-a-squad-six-id',
     'entitlement_ids', jsonb_build_array('nutrition'), 'event_timestamp_ms', 1)),
  (6, jsonb_build_object('id', 'e6', 'type', 'INITIAL_PURCHASE', 'app_user_id', '00000000-0000-0000-0000-0000000016b1',
     'entitlement_ids', jsonb_build_array('nutrition'), 'environment', 'SANDBOX',
     'event_timestamp_ms', (extract(epoch from now()) * 1000)::bigint,
     'expiration_at_ms', (extract(epoch from now() + interval '1 day') * 1000)::bigint)),
  (7, jsonb_build_object('id', 'e7', 'type', 'TRANSFER', 'transferred_from', jsonb_build_array('00000000-0000-0000-0000-0000000016b1'),
     'transferred_to', jsonb_build_array('00000000-0000-0000-0000-0000000016c1'),
     'event_timestamp_ms', (extract(epoch from now()) * 1000)::bigint));

-- Off by default: nothing changes for anyone today.
select is((select subscriptions_live from public.nutrition_settings), false, 'subscriptions start switched off');
select is((select free_daily_scans from public.nutrition_settings), 40, 'everyone keeps 40 estimates a day');

-- Only the server key can apply webhook events.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000016a1"}', true);
select throws_ok($$select public.apply_revenuecat_event((select body from ev where n = 1))$$, '42501', null, 'athletes cannot apply webhook events');
select throws_ok($$insert into public.entitlements (user_id, entitlement, active, last_event_at) values (auth.uid(), 'nutrition', true, now())$$,
  '42501', null, 'athletes cannot grant themselves Nutrition');
select throws_ok($$update public.nutrition_settings set free_daily_scans = 500$$, '42501', null, 'athletes cannot change the allowances');
select throws_ok($$select * from public.revenuecat_events$$, '42501', null, 'athletes cannot read webhook events');
reset role;

set local role service_role;
select is(public.apply_revenuecat_event((select body from ev where n = 1)), 'applied', 'a purchase is applied');
select is(public.apply_revenuecat_event((select body from ev where n = 1)), 'duplicate', 'the same event twice is applied once');
select is(public.apply_revenuecat_event((select body from ev where n = 2)), 'applied', 'a cancellation is applied');
reset role;
select is((select active::text || '|' || will_renew from public.entitlements where user_id = '00000000-0000-0000-0000-0000000016a1'),
  'true|false', 'after cancelling, access lasts until it expires but won''t renew');
select ok(public.has_nutrition('00000000-0000-0000-0000-0000000016a1'), 'the athlete has Nutrition');

set local role service_role;
select is(public.apply_revenuecat_event((select body from ev where n = 3)), 'stale', 'an older event arriving late changes nothing');
select is(public.apply_revenuecat_event((select body from ev where n = 5)), 'ignored', 'an event for someone not on Squad Six is ignored');
select is(public.apply_revenuecat_event((select body from ev where n = 6)), 'applied', 'a sandbox purchase is recorded');
reset role;
select ok(not public.has_nutrition('00000000-0000-0000-0000-0000000016b1'), 'sandbox purchases do not grant access in production');
update public.nutrition_settings set accept_sandbox = true;
select ok(public.has_nutrition('00000000-0000-0000-0000-0000000016b1'), 'they do where sandbox is accepted (staging)');

set local role service_role;
select is(public.apply_revenuecat_event((select body from ev where n = 7)), 'applied', 'a transfer is applied');
reset role;
select ok(public.has_nutrition('00000000-0000-0000-0000-0000000016c1') and not public.has_nutrition('00000000-0000-0000-0000-0000000016b1'),
  'a transfer moves access to the new account');
select is((select count(*)::int from public.revenuecat_events), 6, 'each distinct event is kept once for audit');

-- The allowance: unchanged while off; members and free athletes once live.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000016c1"}', true);
select is((public.nutrition_access() ->> 'daily_scans')::int, 40, 'while off, members get the same 40 as everyone');
select is(public.nutrition_access() ->> 'price_label', null, 'no price is shown while off');
reset role;
update public.nutrition_settings set subscriptions_live = true, free_daily_scans = 0, member_daily_scans = 60, price_label = '$4.99 a month';
set local role authenticated;
select is((public.nutrition_access() ->> 'daily_scans')::int, 60, 'once live, members get the member allowance');
select is(public.begin_food_scan('photo'), 59, 'and can scan');
select is(public.nutrition_access() ->> 'price_label', '$4.99 a month', 'the configured price is shown once live');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000016a1"}', true);
reset role;
set local role service_role;
select public.apply_revenuecat_event((select body from ev where n = 4));
reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000016a1"}', true);
select throws_ok($$select public.begin_food_scan('photo')$$, 'P0001', 'nutrition_required',
  'after it expires, with no free estimates, scanning asks for Nutrition');
select is((select count(*)::int from public.entitlements), 1, 'athletes see only their own entitlement');

select * from finish();
rollback;
