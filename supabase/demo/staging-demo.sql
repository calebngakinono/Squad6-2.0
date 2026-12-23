-- STAGING DEMO DATA (version 4). Never run on production.
--
-- Fills staging with clearly fake squads, athletes, workouts, challenges and chat so every screen has
-- something to show, plus an optional PRESENTER account: a real login you create in the app, placed as
-- captain of a busy demo squad, for presenting the app. How to run it: docs/deployment.md
-- ("Staging demo data").
--
-- What it creates (all labelled as demo):
--   * 40 demo athletes: names start with "Demo", emails end in @demo.squadsix.invalid, no password, so nobody
--     can sign in as them. One extra demo athlete has no squad and is asking to join the presenter's squad.
--   * 8 squads named "Demo · ...", in Saint George, Salt Lake City, Denver (US), Toronto (CA) and London (GB).
--     "Demo · Trail Starters" has 3 members (earns points, not ranked: the four-member rule). "Demo · Wasatch
--     Wolves" has planned a new home city for next season. "Demo · Summit Crew" is the presenter's squad.
--   * Workouts over the last 8 weeks up to now (device id "demo-seed"), with the measurements a phone would
--     record. Running the script again tops it up to today. The presenter has no workout today, so finishing
--     one live during a presentation paints today's mark.
--   * Weekly tiers and Squad week joined for this week; chat messages, workout shares and reactions in every
--     demo squad; one demo athlete hidden from the People rankings.
--   * Profile pictures on 9 demo athletes and a Social feed: photo, text and workout posts with likes,
--     comments and follows (version 3). Photos are CC0 stock (supabase/demo/media), uploaded with
--     scripts/demo-media/upload.mjs.
--   * Version 4 (2026-12-10): gym sets use the app's exercise names (Back squat, Barbell row, Walking lunge)
--     and carry weights that climb a little over the 8 weeks, so exercise history and progress charts have
--     something to show (weight is never used for points). With a presenter: two direct-message
--     conversations with squadmates the presenter follows back (one unread), plus two more mutual follows.
--     The run leaves no push notifications to send (scoring, challenges, chat and messages all queue them
--     for this backdated activity; the script marks its own as sent).
--   * Points are NOT inserted: the real scoring engine scores the workouts (and challenges) when this script
--     runs, exactly as it scores real ones, so every point traces to a workout and rule v1. Workout shares in
--     chat copy the server's own score, like the app's Share button.
--
-- Safe to run again: fixed ids, existing rows are left alone, it only adds rows. To remove all of it, run
-- supabase/demo/staging-demo-remove.sql.

begin;

-- 0. The presenter ---------------------------------------------------------------------------------
-- 1) In the app (pointed at staging), create an account with this email and finish onboarding.
-- 2) Put the email below (leave it empty to skip). The account must not be in another squad.
create temp table demo_settings (presenter_email text) on commit drop;
insert into demo_settings values ('');  -- e.g. 'presenter@yourdomain.com'

-- 1. Refuse to run anywhere that is not marked as staging (or a developer's local database) -------
-- Staging is marked once with:  insert into public.deployment_environment (name) values ('staging');
do $$
begin
  if not exists (select 1 from public.deployment_environment where name in ('staging', 'local')) then
    raise exception 'Refusing to load demo data: this database is not marked as staging. On STAGING only, run once: '
      'insert into public.deployment_environment (name) values (''staging''); then run this script again.';
  end if;
end;
$$;

-- 2. Scoring on (staging only), early enough for 8 weeks of demo workouts ----------------------------
-- Rule versions normally can't be moved back in time, and closed seasons aren't scored (20261223010000). Demo history
-- needs both, so the guard is off for this one line and closed periods are open until the end of step 6.
alter table public.scoring_rule_versions disable trigger scoring_rule_versions_guard;
select public.set_scoring_active('v1', least(
  coalesce((select active_from from public.scoring_rule_versions where version = 'v1'), 'infinity'::timestamptz),
  date_trunc('day', now()) - interval '63 days'));
alter table public.scoring_rule_versions enable trigger scoring_rule_versions_guard;
create temp table demo_closed on commit drop as
select id, finalized_at from public.competition_periods where finalized_at is not null;
update public.competition_periods set finalized_at = null where id in (select id from demo_closed);

-- 3. Squads and athletes ----------------------------------------------------------------------------
-- A stable pseudo-random number 0-999 from a text seed, so every run produces the same data.
create function pg_temp.h(seed text) returns int language sql immutable as $$
  select abs(('x' || substr(md5(seed), 1, 8))::bit(32)::int) % 1000;
$$;
create function pg_temp.id(seed text) returns uuid language sql immutable as $$
  select md5('squadsix-demo-' || seed)::uuid;
$$;

create temp table demo_squads (n int primary key, name text, city_id bigint, tz text, size int, keenness int) on commit drop;
insert into demo_squads values
  (1, 'Demo · Red Rocks Runners', 5546220, 'America/Denver',  6, 65),
  (2, 'Demo · Dawn Patrol',       5546220, 'America/Denver',  4, 75),
  (3, 'Demo · Trail Starters',    5546220, 'America/Denver',  3, 70),
  (4, 'Demo · Wasatch Wolves',    5780993, 'America/Denver',  5, 55),
  (5, 'Demo · Mile High Six',     5419384, 'America/Denver',  6, 50),
  (6, 'Demo · Lakeshore Movers',  6167865, 'America/Toronto', 6, 60),
  (7, 'Demo · Thames Striders',   2643743, 'Europe/London',   4, 70),
  -- The presenter's squad: 5 demo members, and the presenter as captain makes 6.
  (8, 'Demo · Summit Crew',       5546220, 'America/Denver',  5, 80);

create temp table demo_people on commit drop as
select s.n as squad, p, pg_temp.id('user-' || s.n || '-' || p) as user_id, s.tz, s.city_id, s.keenness,
       'Demo ' || (array['Ana','Ben','Cleo','Dev','Eli','Fay','Gus','Hana','Ivo','Jade','Kai','Lena','Milo','Nia',
                         'Omar','Pia','Quin','Rosa','Sami','Tess','Uma','Vic','Wren','Xavi','Yara','Zane','Abe',
                         'Bea','Cy','Dina','Ezra','Flo','Gio','Hope','Ines','Jules','Kofi','Lior','Mara','Noor',
                         'Otto','Paz','Remy','Sol','Tara','Ugo','Vera','Wes'])[(s.n - 1) * 6 + p]
         || ' ' || chr(64 + 1 + pg_temp.h('initial' || s.n || p) % 26) || '.' as display_name
from demo_squads s, generate_series(1, s.size) p;

-- One demo athlete without a squad, asking to join the presenter's squad.
insert into demo_people values (0, 1, pg_temp.id('user-extra-1'), 'America/Denver', 5546220, 60, 'Demo Rafa M.');

insert into auth.users (id, instance_id, aud, role, email, created_at, updated_at)
select user_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
       'demo-' || squad || '-' || p || '@demo.squadsix.invalid', now() - interval '70 days', now() - interval '70 days'
from demo_people
on conflict (id) do nothing;

-- The signup trigger created the profiles; fill them in.
update public.profiles pr set display_name = d.display_name, city_id = d.city_id
from demo_people d where pr.id = d.user_id and pr.display_name is distinct from d.display_name;
update public.profile_private pp set home_timezone = d.tz, weekly_commitment = 3 + d.p % 2,
       onboarding_completed_at = coalesce(pp.onboarding_completed_at, now() - interval '70 days')
from demo_people d where pp.user_id = d.user_id and pp.home_timezone is null;

-- The presenter: must exist (created in the app) and not be in another squad.
create temp table demo_presenter on commit drop as
select u.id as user_id from auth.users u, demo_settings s
where s.presenter_email <> '' and lower(u.email) = lower(s.presenter_email);
do $$
begin
  if (select presenter_email from demo_settings) <> '' and not exists (select 1 from demo_presenter) then
    raise exception 'No account with the presenter email yet: create it in the app (pointed at staging) first.';
  end if;
  if exists (select 1 from public.squad_members m join demo_presenter p on p.user_id = m.user_id
             where m.left_at is null and m.squad_id <> md5('squadsix-demo-squad-8')::uuid) then
    raise exception 'The presenter account is in another squad. Leave it in the app first, then run this again.';
  end if;
end;
$$;
update public.profiles pr set city_id = 5546220 from demo_presenter p where pr.id = p.user_id and pr.city_id is null;
update public.profile_private pp set home_timezone = coalesce(pp.home_timezone, 'America/Denver'),
       weekly_commitment = coalesce(pp.weekly_commitment, 4),
       onboarding_completed_at = coalesce(pp.onboarding_completed_at, now())
from demo_presenter p where pp.user_id = p.user_id;

insert into public.squads (id, name, city, city_id, description, created_by, created_at)
select pg_temp.id('squad-' || s.n), s.name, 'demo', s.city_id,
       'Demo squad for testing. These are not real people or real workouts.',
       pg_temp.id('user-' || s.n || '-1'), now() - interval '70 days'
from demo_squads s
on conflict (id) do nothing;

insert into public.squad_members (id, squad_id, user_id, role, joined_at)
select pg_temp.id('member-' || d.squad || '-' || d.p), pg_temp.id('squad-' || d.squad), d.user_id,
       -- In the presenter's squad the presenter is captain, so the demo members are not.
       case when d.p = 1 and (d.squad <> 8 or not exists (select 1 from demo_presenter)) then 'captain' else 'member' end,
       now() - interval '70 days'
from demo_people d
where d.squad > 0
on conflict (id) do nothing;

-- If squad 8 was loaded earlier without a presenter, hand the captaincy over now (one captain at a time).
update public.squad_members set role = 'member'
where squad_id = pg_temp.id('squad-8') and role = 'captain' and exists (select 1 from demo_presenter)
  and user_id not in (select user_id from demo_presenter);
insert into public.squad_members (id, squad_id, user_id, role, joined_at)
select pg_temp.id('member-presenter'), pg_temp.id('squad-8'), p.user_id, 'captain', now() - interval '70 days'
from demo_presenter p
on conflict (id) do nothing;

insert into public.squad_invite_codes (squad_id, code)
select pg_temp.id('squad-' || n), public.generate_invite_code() from demo_squads
on conflict (squad_id) do nothing;

-- A pending request to join the presenter's squad (the captain's "Waiting to join").
insert into public.squad_join_requests (id, squad_id, user_id, status, created_at, note)
select pg_temp.id('request-extra-1'), pg_temp.id('squad-8'), pg_temp.id('user-extra-1'), 'pending', now() - interval '3 hours',
       'Demo request: I run before work most days and want a squad that keeps me honest.'
where exists (select 1 from demo_presenter)
on conflict (id) do nothing;

-- Wasatch Wolves have planned a move to Saint George from next season; one athlete hides from rankings.
insert into public.squad_home_cities (squad_id, from_season, city_id)
values (pg_temp.id('squad-4'), extract(year from now())::int + 1, 5546220)
on conflict do nothing;
update public.profile_private set hide_from_rankings = true where user_id = pg_temp.id('user-5-6');

-- 4. Workouts ---------------------------------------------------------------------------------------
-- At most one per athlete per day, over the last 8 weeks up to now. Plausible paces and durations only.
-- The presenter trains often but has no workout today (finish one live to paint today's mark).
create temp table demo_trainees on commit drop as
select user_id, squad, tz, keenness from demo_people where squad > 0
union all
select p.user_id, 8, 'America/Denver', 85 from demo_presenter p;

create temp table demo_workouts on commit drop as
with days as (
  select d.*, day::date as local_date, pg_temp.h('day' || d.user_id || day) as roll
  from demo_trainees d,
       generate_series((now() at time zone d.tz)::date - 55, (now() at time zone d.tz)::date, interval '1 day') day
), picked as (
  select *,
         (array['run', 'walk', 'run', 'cycle', 'strength', 'walk'])[1 + pg_temp.h('activity' || user_id || local_date) % 6] as activity,
         pg_temp.h('minutes' || user_id || local_date) as r1,
         pg_temp.h('pace' || user_id || local_date) as r2
  from days
  where roll < keenness * 10
    and not (user_id in (select user_id from demo_presenter) and local_date = (now() at time zone tz)::date)
), timed as (
  select *,
         case activity when 'run' then 25 + r1 % 31 when 'walk' then 25 + r1 % 36
                       when 'cycle' then 35 + r1 % 41 else 35 + r1 % 26 end as minutes,
         ((local_date + make_interval(hours => 6 + r2 % 13, mins => r1 % 60)) at time zone tz) as started_at
  from picked
)
select pg_temp.id('workout-' || user_id || '-' || local_date) as id, user_id, squad, tz, local_date, activity, minutes,
       started_at, r2
from timed
-- Only workouts that are already over.
where started_at + make_interval(mins => minutes) < now();

insert into public.workout_sessions
  (id, user_id, client_session_id, activity, state, version, started_at, ended_at, active_seconds,
   home_timezone, local_date, squad_id, device_id, created_at)
select w.id, w.user_id, w.id, w.activity, 'submitted', 2, w.started_at, w.started_at + make_interval(mins => w.minutes),
       w.minutes * 60, w.tz, w.local_date, pg_temp.id('squad-' || w.squad), 'demo-seed', w.started_at
from demo_workouts w
on conflict (id) do nothing;

insert into public.workout_session_events (session_id, client_event_id, kind, server_at, client_at, effective_at, device_id)
select w.id, pg_temp.id('event-' || w.id || '-' || e.kind), e.kind, e.at, e.at, e.at, 'demo-seed'
from demo_workouts w,
     lateral (values ('start', w.started_at), ('finish', w.started_at + make_interval(mins => w.minutes))) e (kind, at)
on conflict (session_id, client_event_id) do nothing;

-- Strength: sets logged live, evenly spread through the workout, named as in the app's exercise library.
-- The weight (version 4) is pg_temp.demo_kg below: never used for points.
create function pg_temp.demo_kg(exercise text, user_id uuid, local_date date) returns numeric language sql stable as $$
  select round(
    (case exercise when 'Back squat' then 80 when 'Bench press' then 60 when 'Deadlift' then 100
                   when 'Barbell row' then 55 when 'Overhead press' then 40 else 16 end)
    * (0.75 + pg_temp.h('strong' || user_id) % 50 / 100.0)            -- each athlete's own strength
    * (1 + 0.02 * greatest(0, 8 - (current_date - local_date) / 7))    -- a little heavier each week
    / 2.5) * 2.5;
$$;

insert into public.strength_sets (session_id, client_set_id, exercise, reps, weight_kg, server_at, client_at, effective_at)
select w.id, pg_temp.id('set-' || w.id || '-' || i), x.exercise, 6 + (w.r2 + i) % 7,
       pg_temp.demo_kg(x.exercise, w.user_id, w.local_date), t, t, t
from demo_workouts w,
     generate_series(0, 7 + w.r2 % 11) i,
     lateral (select (array['Back squat', 'Bench press', 'Deadlift', 'Barbell row', 'Overhead press', 'Walking lunge'])[1 + i % 6] as exercise) x,
     lateral (select w.started_at + make_interval(secs => 60 + i * ((w.minutes * 60 - 120.0) / (7 + w.r2 % 11)))) s (t)
where w.activity = 'strength'
on conflict (session_id, client_set_id) do nothing;

-- Sets loaded by versions 1 to 3: the library's names and the same weights.
update public.strength_sets ss
set exercise = case ss.exercise when 'Squat' then 'Back squat' when 'Row' then 'Barbell row'
                                when 'Lunge' then 'Walking lunge' else ss.exercise end
from public.workout_sessions ws
where ws.id = ss.session_id and ws.device_id = 'demo-seed' and ss.exercise in ('Squat', 'Row', 'Lunge');
update public.strength_sets ss
set weight_kg = pg_temp.demo_kg(ss.exercise, ws.user_id, ws.local_date)
from public.workout_sessions ws
where ws.id = ss.session_id and ws.device_id = 'demo-seed' and ss.weight_kg is null;

-- Measurements a phone would have recorded. Distance from a plausible pace for each activity.
insert into public.workout_metrics (session_id, metric, value, source, provenance)
select w.id, m.metric, m.value, m.source, 'live'
from demo_workouts w,
     lateral (select case w.activity
                       when 'run' then w.minutes / (5.0 + (w.r2 % 26) / 10.0)              -- 5:00 to 7:30 per km
                       when 'walk' then w.minutes / 60.0 * (4.8 + (w.r2 % 16) / 10.0)      -- 4.8 to 6.3 km/h
                       when 'cycle' then w.minutes / 60.0 * (17 + w.r2 % 12)               -- 17 to 28 km/h
                     end as km) d,
     lateral (values
       ('distance_m', round(d.km * 1000, 1), 'gps'),
       ('gps_coverage', 0.85 + (w.r2 % 14) / 100.0, 'gps'),
       ('gps_points', w.minutes * 55, 'gps'),
       ('gps_excluded_m', 0, 'gps'),
       ('gps_mocked_points', 0, 'gps'),
       ('steps', round(w.minutes * case w.activity when 'run' then 160 else 110 end), 'pedometer'),
       ('motion_coverage', 0.8 + (w.r2 % 16) / 100.0, 'pedometer')
     ) m (metric, value, source)
where w.activity in ('run', 'walk', 'cycle')
  and not (w.activity = 'cycle' and m.source = 'pedometer') -- the app does not count steps on rides
on conflict on constraint workout_metrics_pkey do nothing;

-- 5. This week's challenges (joined at the start of the week, so this week's workouts count) ---------
do $$
declare
  t record;
  starts timestamptz;
begin
  for t in select * from demo_trainees loop
    starts := (date_trunc('week', now() at time zone t.tz)) at time zone t.tz;
    begin
      perform public.challenge_join_at(t.user_id, 'weekly-tiers-v1', 'current', starts + interval '1 minute');
    exception when others then null; -- already joined, or the challenge isn't running: leave it
    end;
    if t.squad in (1, 2, 8) then
      begin
        perform public.challenge_join_at(t.user_id, 'squad-week-v1', 'current', starts + interval '1 minute');
      exception when others then null;
      end;
    end if;
  end loop;
end;
$$;

-- 6. Score every demo day with the real scoring engine (workouts, then challenges). Running it again
-- changes nothing: a workout is awarded once.
select count(public.score_day(user_id, local_date)) as days_scored
from (select distinct w.user_id, w.local_date from public.workout_sessions w
      where w.device_id = 'demo-seed' and w.local_date >= current_date - 60) x;
update public.competition_periods p set finalized_at = c.finalized_at from demo_closed c where c.id = p.id;

-- 7. Squad chat: a few messages, shared workouts (copied from the server's own score) and reactions ----
create temp table demo_lines (k int primary key, body text) on commit drop;
insert into demo_lines values
  (1, 'Morning crew, who''s getting one in before work?'),
  (2, 'Done. Legs are complaining but I''m on the board for today.'),
  (3, 'Rest day for me, back at it tomorrow.'),
  (4, 'Two more counted workouts and I hit Silver this week.'),
  (5, 'Anyone up for the long loop on Saturday?'),
  (6, 'In. 7 am at the trailhead?'),
  (7, 'Proud of this squad. Everyone''s on the board this week.'),
  (8, 'Missed yesterday, making it up today.');

-- Text messages: 6 per squad over the last 3 days, from different members.
insert into public.squad_messages (id, squad_id, user_id, kind, body, created_at)
select pg_temp.id('msg-' || s.n || '-' || g.i), pg_temp.id('squad-' || s.n),
       pg_temp.id('user-' || s.n || '-' || (1 + (g.i + s.n) % s.size)), 'text',
       (select l.body from demo_lines l where l.k = 1 + (s.n + g.i) % 8),
       now() - make_interval(hours => (6 - g.i) * 11 + 1)
from demo_squads s, generate_series(1, 6) g (i)
on conflict (id) do nothing;

-- Each squad: the latest workout of two members, shared to the chat.
insert into public.squad_messages (id, squad_id, user_id, kind, body, workout_session_id, workout, created_at)
select pg_temp.id('share-' || s.n || '-' || k), pg_temp.id('squad-' || s.n), w.user_id, 'workout',
       case k when 1 then 'Today''s one.' else null end, w.id,
       jsonb_build_object('activity', w.activity, 'active_minutes', round(w.active_seconds / 60.0), 'local_date', w.local_date,
         'outcome', case when sc.status = 'accepted' then 'counted'
                         when sc.status = 'recorded' and cardinality(sc.categories) = 0 then 'unverified' else 'other' end,
         'points', case when sc.status = 'accepted' then sc.total else 0 end),
       w.ended_at + interval '10 minutes'
from demo_squads s, generate_series(1, 2) k,
     lateral (select * from public.workout_sessions ws
              where ws.user_id = pg_temp.id('user-' || s.n || '-' || k) and ws.device_id = 'demo-seed'
              order by ws.started_at desc limit 1) w
left join public.workout_scores sc on sc.session_id = w.id
on conflict (id) do nothing;

-- The presenter shares their latest workout too.
insert into public.squad_messages (id, squad_id, user_id, kind, body, workout_session_id, workout, created_at)
select pg_temp.id('share-presenter'), pg_temp.id('squad-8'), w.user_id, 'workout', 'Yesterday''s session.', w.id,
       jsonb_build_object('activity', w.activity, 'active_minutes', round(w.active_seconds / 60.0), 'local_date', w.local_date,
         'outcome', case when sc.status = 'accepted' then 'counted'
                         when sc.status = 'recorded' and cardinality(sc.categories) = 0 then 'unverified' else 'other' end,
         'points', case when sc.status = 'accepted' then sc.total else 0 end),
       w.ended_at + interval '10 minutes'
from demo_presenter p,
     lateral (select * from public.workout_sessions ws where ws.user_id = p.user_id and ws.device_id = 'demo-seed'
              order by ws.started_at desc limit 1) w
left join public.workout_scores sc on sc.session_id = w.id
on conflict (id) do nothing;

-- Reactions from squadmates on the shares.
insert into public.squad_message_reactions (message_id, squad_id, user_id, reaction, created_at)
select m.id, m.squad_id, pg_temp.id('user-' || s.n || '-' || r.p),
       (array['strong', 'fire', 'clap', 'like'])[1 + (r.p + s.n) % 4], m.created_at + interval '20 minutes'
from demo_squads s
join public.squad_messages m on m.squad_id = pg_temp.id('squad-' || s.n) and m.kind = 'workout'
cross join lateral (select p from generate_series(1, s.size) p where pg_temp.id('user-' || s.n || '-' || p) <> m.user_id limit 3) r
on conflict do nothing;

-- The presenter has read everything except the last day or so.
insert into public.squad_chat_reads (squad_id, user_id, last_read_at)
select pg_temp.id('squad-8'), p.user_id, now() - interval '30 hours' from demo_presenter p
on conflict (squad_id, user_id) do nothing;

-- 8. Profile pictures and Social (version 3) ------------------------------------------------------------
-- Photos (CC0 stock, supabase/demo/media) are uploaded separately with scripts/demo-media/upload.mjs; until
-- then avatars show initials and photo posts show an empty frame. Paths are fixed per demo athlete.

create temp table demo_faces (squad int, p int, n int) on commit drop;
insert into demo_faces values (8, 1, 1), (8, 2, 2), (8, 3, 3), (8, 4, 4), (8, 5, 5), (1, 1, 6), (1, 2, 7), (1, 3, 8), (1, 4, 9);
update public.profiles pr set avatar_path = d.user_id || '/demo-face-' || f.n || '.jpg'
from demo_faces f join demo_people d on d.squad = f.squad and d.p = f.p
where pr.id = d.user_id and pr.avatar_path is null;

create temp table demo_posts (n int primary key, squad int, p int, body text, photo int, hours_ago int) on commit drop;
insert into demo_posts values
  (1, 8, 1, 'Sunrise loop above town. Legs were heavy, the view was worth it.', 1, 3),
  (2, 8, 2, 'Commute miles count too.', 2, 9),
  (3, 1, 1, 'Balance work after a long week.', 3, 20),
  (4, 1, 2, 'Trail day with the crew. Eight miles, two wrong turns.', 4, 30),
  (5, 8, 3, 'First swim back since summer.', 5, 44),
  (6, 1, 3, 'The dog approved of this walk.', 6, 56),
  (7, 8, 4, 'Back day. Coffee after.', 7, 70),
  (8, 1, 4, 'Race morning nerves.', 8, 90),
  (9, 8, 5, 'Six weeks of not skipping Mondays. Who''s in tomorrow at 6?', null, 5),
  (10, 2, 1, 'Tip: lay your shoes out the night before. Works every time.', null, 14),
  (11, 4, 1, 'Rest day. Back at it tomorrow.', null, 26),
  (12, 6, 2, 'Hit my weekly goal by Thursday for the first time.', null, 50);

insert into public.social_posts (id, author_id, kind, body, city_id, media_path, media_width, media_height, created_at)
select pg_temp.id('post-' || x.n), d.user_id, case when x.photo is null then 'text' else 'photo' end, x.body, d.city_id,
       case when x.photo is not null then d.user_id || '/demo-post-' || x.photo || '.jpg' end,
       case when x.photo is not null then 1200 end, case when x.photo is not null then 900 end,
       now() - make_interval(hours => x.hours_ago)
from demo_posts x join demo_people d on d.squad = x.squad and d.p = x.p
on conflict do nothing;

-- Workout shares, built from each athlete's latest scored demo workout (like the app's Share button).
insert into public.social_posts (id, author_id, kind, body, city_id, workout_session_id, card, created_at)
select pg_temp.id('post-w-' || d.squad || '-' || d.p), d.user_id, 'workout', 'Another one in the books.', d.city_id, w.id,
       jsonb_build_object('activity', w.activity, 'active_minutes', round(w.active_seconds / 60.0), 'local_date', w.local_date,
         'outcome', case when sc.status = 'accepted' then 'counted'
                         when sc.status = 'recorded' and cardinality(sc.categories) = 0 then 'unverified' else 'other' end,
         'points', case when sc.status = 'accepted' then sc.total else 0 end),
       least(now() - interval '1 hour', w.ended_at + interval '15 minutes')
from demo_people d
cross join lateral (select * from public.workout_sessions ws where ws.user_id = d.user_id and ws.device_id = 'demo-seed'
                    and ws.state in ('submitted', 'accepted') order by ws.started_at desc limit 1) w
left join public.workout_scores sc on sc.session_id = w.id
where (d.squad, d.p) in ((2, 1), (5, 2), (7, 1), (8, 2))
on conflict do nothing;

-- Likes and comments from other demo athletes.
insert into public.social_likes (post_id, user_id, created_at)
select sp.id, d.user_id, sp.created_at + interval '30 minutes'
from public.social_posts sp
join demo_people d on d.user_id <> sp.author_id
where sp.author_id in (select user_id from demo_people) and pg_temp.h(sp.id::text || d.user_id::text) < 110
on conflict do nothing;

insert into public.social_comments (id, post_id, author_id, body, created_at)
select pg_temp.id('comment-' || c.n), pg_temp.id('post-' || c.post), d.user_id, c.body, now() - make_interval(hours => c.hours_ago)
from (values (1, 1, 8, 2, 'That view!', 2), (2, 1, 1, 1, 'Worth every step.', 2), (3, 9, 8, 1, 'I''m in. 6 sharp.', 4),
             (4, 12, 6, 1, 'Huge. Keep it going!', 48), (5, 4, 1, 3, 'Which trail?', 28), (6, 5, 8, 5, 'Welcome back to the water.', 40))
     as c (n, post, squad, p, body, hours_ago)
join demo_people d on d.squad = c.squad and d.p = c.p
on conflict (id) do nothing;

update public.social_posts sp
set like_count = (select count(*) from public.social_likes l where l.post_id = sp.id),
    comment_count = (select count(*) from public.social_comments c where c.post_id = sp.id and c.deleted_at is null)
where sp.author_id in (select user_id from demo_people);

-- Follows: demo athletes follow a few others, and the presenter follows Red Rocks Runners (so For you has
-- people to show first).
insert into public.user_follows (follower_id, followed_id, created_at)
select a.user_id, b.user_id, now() - interval '20 days'
from demo_people a join demo_people b on a.user_id <> b.user_id
where pg_temp.h('follow' || a.user_id || b.user_id) < 50
on conflict do nothing;
insert into public.squad_follows (follower_id, squad_id, created_at)
select p.user_id, pg_temp.id('squad-1'), now() - interval '1 day' from demo_presenter p
on conflict do nothing;

-- 9. Direct messages (version 4) -------------------------------------------------------------------
-- The presenter and four squadmates follow each other (so they can message); two of them already talk.
-- One message is unread. Skipped without a presenter, or before the direct-messages migration is applied.
insert into public.user_follows (follower_id, followed_id, created_at)
select f.a, f.b, now() - interval '30 days'
from demo_presenter p
join demo_people d on d.squad = 8 and d.p between 1 and 4
cross join lateral (values (p.user_id, d.user_id), (d.user_id, p.user_id)) f (a, b)
on conflict do nothing;

create temp table demo_dms (thread int, n int, from_presenter boolean, body text, minutes_ago int) on commit drop;
insert into demo_dms values
  (1, 1, false, 'Saturday long run still on? Thinking 7am from the park.', 2900),
  (1, 2, true, 'Yes. 7am works. Easy pace?', 2860),
  (1, 3, false, 'Easy pace, coffee after.', 2850),
  (1, 4, false, 'Saw your streak. Don''t break it tomorrow!', 40),
  (2, 1, true, 'How was the swim?', 1500),
  (2, 2, false, 'Rusty but good. Going again Thursday if you want to join.', 1440),
  (2, 3, true, 'Count me in.', 1430);

do $$
begin
  if to_regclass('public.dm_threads') is null or not exists (select 1 from demo_presenter) then
    return;
  end if;
  -- Thread 1 with squadmate 1, thread 2 with squadmate 2 (smaller id first, as the app stores them).
  create temp table demo_dm_pairs on commit drop as
  select t.thread, pg_temp.id('dm-thread-' || t.thread || '-' || p.user_id) as id, p.user_id as presenter, d.user_id as mate
  from demo_presenter p join (values (1), (2)) t (thread) on true
  join demo_people d on d.squad = 8 and d.p = t.thread;

  insert into public.dm_threads (id, user_a, user_b, created_at)
  select id, least(presenter, mate), greatest(presenter, mate), now() - interval '3 days' from demo_dm_pairs
  on conflict do nothing;
  -- A pair that already talks keeps its one conversation: use that one.
  update demo_dm_pairs x set id = t.id
  from public.dm_threads t where t.user_a = least(x.presenter, x.mate) and t.user_b = greatest(x.presenter, x.mate);

  insert into public.dm_messages (id, thread_id, sender_id, body, created_at)
  select pg_temp.id('dm-' || x.id || '-' || m.n), x.id, case when m.from_presenter then x.presenter else x.mate end, m.body,
         now() - make_interval(mins => m.minutes_ago)
  from demo_dm_pairs x join demo_dms m on m.thread = x.thread
  on conflict (id) do nothing;

  update public.dm_threads t set last_message_at = (select max(created_at) from public.dm_messages m where m.thread_id = t.id)
  where t.id in (select id from demo_dm_pairs);

  -- Read: the squadmates have read everything; the presenter all but the newest message in thread 1.
  insert into public.dm_reads (thread_id, user_id, last_read_at)
  select x.id, x.mate, now() from demo_dm_pairs x
  union all
  select x.id, x.presenter, case when x.thread = 1 then now() - interval '47 hours' else now() end from demo_dm_pairs x
  on conflict (thread_id, user_id) do nothing;
end;
$$;

-- 10. No pushes for any of this (version 4) ---------------------------------------------------------
-- Scoring, challenges, chat and messages above queued notifications through the usual triggers, all for
-- backdated demo activity (on staging that was hundreds, a few of them to the presenter's phone). Everything
-- this script queued carries this transaction's timestamp, so mark exactly those as already sent.
update public.notification_outbox set sent_at = now() where sent_at is null and created_at = now();

commit;

-- What was loaded:
select s.name, public.city_label(s.city_id) as founding_city, count(distinct m.user_id) as members,
       (select count(*) from public.workout_sessions w where w.squad_id = s.id) as workouts,
       coalesce((select sum(points) from public.points_ledger l where l.squad_id = s.id), 0) as points,
       (select count(*) from public.squad_messages c where c.squad_id = s.id) as chat_messages
from public.squads s join public.squad_members m on m.squad_id = s.id and m.left_at is null
where s.name like 'Demo · %'
group by s.id order by points desc;
