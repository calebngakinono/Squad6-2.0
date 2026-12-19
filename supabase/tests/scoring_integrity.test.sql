begin;
select plan(11);

-- Fixes from docs/scoring-integrity.md (supabase/migrations/*_scoring_integrity.sql):
-- squad hopping waits a week, and past boards use membership as it was at the end of the period.
insert into auth.users (id, email)
select ('00000000-0000-0000-0000-0000000000' || lpad(n::text, 2, '0'))::uuid, 'i' || n || '@example.com' from generate_series(1, 12) n;
create function pg_temp.uid(n int) returns uuid language sql immutable as $$
  select ('00000000-0000-0000-0000-0000000000' || lpad(n::text, 2, '0'))::uuid
$$;
create function pg_temp.act_as(n int) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', pg_temp.uid(n))::text, true);
$$;
update public.profile_private set home_timezone = 'UTC';
update public.profiles set display_name = 'I' || right(id::text, 2), city_id = 5419384;
create temp table ctx (k text primary key, v text);
create function pg_temp.get(key text) returns text language sql as $$ select v from ctx where k = key $$;
grant execute on function pg_temp.uid(int), pg_temp.act_as(int), pg_temp.get(text) to authenticated;
grant all on ctx to authenticated;

-- 1. Squad hopping ------------------------------------------------------------------------------------
-- u1 captains Dawn Patrol, u2 captains Night Owls; u3 and u4 are in Dawn Patrol.
set local role authenticated;
select pg_temp.act_as(1);
insert into ctx values ('dawn', public.create_squad('Dawn Patrol', 5419384));
insert into ctx values ('dawn_code', (select code from public.squad_invite_codes where squad_id = pg_temp.get('dawn')::uuid));
select pg_temp.act_as(2);
insert into ctx values ('owls', public.create_squad('Night Owls', 5419384));
insert into ctx values ('owls_code', (select code from public.squad_invite_codes where squad_id = pg_temp.get('owls')::uuid));
reset role;
insert into public.squad_members (squad_id, user_id, role)
values (pg_temp.get('dawn')::uuid, pg_temp.uid(3), 'member'), (pg_temp.get('dawn')::uuid, pg_temp.uid(4), 'member');
set local role authenticated;

select pg_temp.act_as(3);
select public.leave_squad();
select throws_ok(format($$select public.request_to_join(%L)$$, pg_temp.get('owls_code')), 'P0001', 'squad_switch_wait',
  'leaving a squad and asking to join another the same week is refused');
select lives_ok(format($$select public.request_to_join(%L)$$, pg_temp.get('dawn_code')), 'going back to the same squad is fine');

select pg_temp.act_as(1);
select public.remove_squad_member(pg_temp.uid(4));
select pg_temp.act_as(4);
select lives_ok(format($$select public.request_to_join(%L)$$, pg_temp.get('owls_code')),
  'someone the captain removed can join another squad straight away');

-- u5 was the only member of a squad and left, so it closed: no wait.
select pg_temp.act_as(5);
select public.create_squad('Party Of One', 5419384);
select public.leave_squad();
select lives_ok(format($$select public.request_to_join(%L)$$, pg_temp.get('owls_code')),
  'leaving a squad that then closes is not hopping');

-- u6 left Dawn Patrol eight days ago.
reset role;
insert into public.squad_members (squad_id, user_id, role, joined_at, left_at, left_reason)
values (pg_temp.get('dawn')::uuid, pg_temp.uid(6), 'member', now() - interval '30 days', now() - interval '8 days', 'left');
set local role authenticated;
select pg_temp.act_as(6);
select lives_ok(format($$select public.request_to_join(%L)$$, pg_temp.get('owls_code')), 'after a week, any squad is open again');
select pg_temp.act_as(3);
select lives_ok($$select public.create_squad('Fresh Start', 5419384)$$, 'starting your own squad is never held back');
select is(public.squad_switch_wait(), interval '7 days', 'the wait is one week');

-- 2. Past boards keep the membership they had ----------------------------------------------------------
-- Old Guard had four members all November; one left on 5 December. Gone Squad had four members and closed
-- on 10 December. Both still rank in November.
reset role;
insert into public.squads (id, name, city, city_id, created_at) values
  ('cccccccc-0000-0000-0000-000000000001', 'Old Guard', 'x', 5419384, '2026-10-01'),
  ('cccccccc-0000-0000-0000-000000000002', 'Gone Squad', 'x', 5419384, '2026-10-01');
insert into public.squad_members (squad_id, user_id, role, joined_at, left_at, left_reason)
select 'cccccccc-0000-0000-0000-000000000001', pg_temp.uid(n), case when n = 7 then 'captain' else 'member' end, '2026-10-01',
       case when n = 10 then '2026-12-05'::timestamptz end, case when n = 10 then 'left' end
from generate_series(7, 10) n;
insert into auth.users (id, email)
select ('dddddddd-0000-0000-0000-00000000000' || n)::uuid, 'g' || n || '@example.com' from generate_series(1, 4) n;
update public.profile_private set home_timezone = 'UTC' where home_timezone is null;
insert into public.squad_members (squad_id, user_id, role, joined_at, left_at, left_reason)
select 'cccccccc-0000-0000-0000-000000000002', ('dddddddd-0000-0000-0000-00000000000' || n)::uuid,
       case when n = 1 then 'captain' else 'member' end, '2026-10-01', '2026-12-10', 'left'
from generate_series(1, 4) n;
update public.squads set archived_at = '2026-12-10' where id = 'cccccccc-0000-0000-0000-000000000002';
insert into public.points_ledger (user_id, squad_id, season, local_date, source_type, source_id, rule_version, kind, points, reason)
values (pg_temp.uid(7), 'cccccccc-0000-0000-0000-000000000001', 2026, '2026-11-10', 'workout', gen_random_uuid(), 'v1', 'award', 800, 'test'),
       (pg_temp.uid(10), 'cccccccc-0000-0000-0000-000000000001', 2026, '2026-11-11', 'workout', gen_random_uuid(), 'v1', 'award', 200, 'test'),
       ('dddddddd-0000-0000-0000-000000000001', 'cccccccc-0000-0000-0000-000000000002', 2026, '2026-11-12', 'workout', gen_random_uuid(), 'v1', 'award', 600, 'test');

set local role authenticated;
select pg_temp.act_as(7);
select is((select string_agg(coalesce(rank::text, '-') || ' ' || name || ' ' || points || ' ' || members, ', ' order by rank nulls last, name)
           from public.leaderboard('squads', 'city', '2026-11')),
  '1 Old Guard 1000 4, 2 Gone Squad 600 4',
  'November: a member who left in December and a squad that closed in December do not change November');
select is((select members from public.leaderboard('squads', 'city', '2026-12') where is_me), 3,
  'this month counts the members the squad has now');
select ok(not (select is_ranked from public.leaderboard('squads', 'city', '2026-12') where is_me),
  'so with three members it is not ranked this month');
select is((select count(*)::int from public.leaderboard('squads', 'city', '2026-12') where name = 'Gone Squad'), 0,
  'a closed squad does not appear in periods after it closed');

select * from finish();
rollback;
