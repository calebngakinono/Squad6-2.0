begin;
select plan(12);

-- One workout name everywhere: Social cards, squad chat cards and push notifications use the workout's own
-- name (Calisthenics, an import's platform name) when it has one, and "Gym" for strength otherwise.
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-000000000ca1', 'wna@example.com'),
  ('00000000-0000-0000-0000-000000000cb1', 'wnb@example.com');
update public.profiles set city_id = 5506956, display_name = 'Tama' where id = '00000000-0000-0000-0000-000000000ca1';
update public.profiles set city_id = 5506956, display_name = 'Lisi' where id = '00000000-0000-0000-0000-000000000cb1';
update public.profile_private set home_timezone = 'UTC'
  where user_id in ('00000000-0000-0000-0000-000000000ca1', '00000000-0000-0000-0000-000000000cb1');
update public.notification_preferences set scoring = true, squad_activity = true
  where user_id in ('00000000-0000-0000-0000-000000000ca1', '00000000-0000-0000-0000-000000000cb1');
insert into public.squads (id, name, city_id, created_by) values
  ('ca000000-0000-0000-0000-000000000001', 'Names Everywhere', 5506956, '00000000-0000-0000-0000-000000000ca1');
insert into public.squad_members (squad_id, user_id, role, joined_at) values
  ('ca000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000ca1', 'captain', now() - interval '10 days'),
  ('ca000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000cb1', 'member', now() - interval '10 days');

-- The words a notification uses.
select is(public.notification_activity_words('strength'), 'a Gym workout', 'a strength workout is a Gym workout');
select is(public.notification_activity_words('strength', 'Calisthenics'), 'a Calisthenics workout', 'Calisthenics by name');
select is(public.notification_activity_words('other', 'Elliptical'), 'an Elliptical workout', 'an import by its name, with "an"');
select is(public.notification_activity_words('strength', 'Traditional Strength Training'), 'a Traditional Strength Training',
  'no "workout" after a name that already says training');
select is(public.notification_activity_words('run', null), 'a run', 'unnamed workouts keep their activity words');
select is((select count(*)::int from pg_proc where proname = 'notification_activity_words'), 1, 'exactly one version of it');

-- A Calisthenics workout counts: the athlete and their squadmate hear its name.
insert into public.workout_sessions (id, user_id, client_session_id, activity, activity_name, state, started_at, ended_at,
                                     active_seconds, home_timezone, local_date, squad_id)
values ('cb000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000ca1', gen_random_uuid(), 'strength', 'Calisthenics',
        'submitted', now() - interval '50 minutes', now() - interval '5 minutes', 2700, 'UTC', current_date,
        'ca000000-0000-0000-0000-000000000001'),
       ('cb000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000ca1', gen_random_uuid(), 'strength', null,
        'submitted', now() - interval '3 days', now() - interval '3 days' + interval '45 minutes', 2700, 'UTC', current_date - 3,
        'ca000000-0000-0000-0000-000000000001');
insert into public.workout_scores (session_id, rule_version, status, categories, base, total)
values ('cb000000-0000-0000-0000-000000000001', 'v1', 'accepted', '{sets}', 170, 170),
       ('cb000000-0000-0000-0000-000000000002', 'v1', 'accepted', '{sets}', 170, 170);
select is((select body from public.notification_outbox where kind = 'scoring' and user_id = '00000000-0000-0000-0000-000000000ca1'),
  'You earned 170 points for a Calisthenics workout.', 'the athlete hears the workout''s name');
select is((select body from public.notification_outbox where kind = 'squad_activity' and user_id = '00000000-0000-0000-0000-000000000cb1'),
  'Tama just finished a Calisthenics workout and earned 170 points.', 'so does their squadmate');

-- Shared cards carry the name; a Gym workout's card has none (the app shows "Gym" from the activity).
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000ca1","role":"authenticated"}', true);
create temp table posts as
  select public.share_workout_to_social('cb000000-0000-0000-0000-000000000001', 'Rings day') as id, 'cali' as k
  union all select public.share_workout_to_social('cb000000-0000-0000-0000-000000000002'), 'gym';
select is((select card ->> 'name' from public.social_posts where id = (select id from posts where k = 'cali')),
  'Calisthenics', 'the Social card names it');
select is((select workout ->> 'name' from public.share_workout_to_squad('cb000000-0000-0000-0000-000000000001', 'Rings day')),
  'Calisthenics', 'the squad chat card names it');
select ok((select not (workout ? 'name') from public.share_workout_to_squad('cb000000-0000-0000-0000-000000000002')),
  'a Gym workout''s chat card has no name key (not a null one)');
select is((select card ->> 'activity' from public.social_posts where id = (select id from posts where k = 'gym')),
  'strength', 'cards still carry the activity, so older app builds keep working');

select * from finish();
rollback;
