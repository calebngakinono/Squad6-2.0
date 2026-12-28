-- Achievements and the trophy cabinet (v2 workstream 5, 2026-12-19). Adds three tables, one privacy
-- setting, one profile column and the functions that award achievements. No existing data changes; existing
-- athletes and squads are given what they have already earned (backfill at the end), dated when they earned it.
--
-- How it works:
-- - achievement_definitions: what can be earned. Changed by migrations only. Each has criteria and a
--   criteria_version, so a later change of rules never rewrites what someone already earned.
-- - athlete_achievements / squad_achievements: one row per award, permanent. award_key is unique, so an award
--   can never be given twice, however often the awarding runs. Rows hold when it was earned, the stats behind it,
--   and (for monthly awards and championships, later) the period, scope, city and country.
-- - Awarded by the server only, when a workout is accepted (trigger on workout_scores). Clients can't write
--   any of it. Achievements count ACCEPTED workouts (the ones that earn competitive points) and use fixed
--   thresholds, never a person's own weekly goal (docs/scoring-integrity.md).
-- - These replace the milestones the app used to work out on the phone (packages/shared/src/progress.ts).
-- - Privacy: profile_private.hide_achievements hides the cabinet and the featured badge from everyone else.

-- 1. What can be earned --------------------------------------------------------------------------------
create table public.achievement_definitions (
  key text primary key check (key ~ '^[a-z0-9_]{2,48}$'),
  -- milestone, consistency and special: anyone can earn them. monthly_award, season_trophy, championship:
  -- exclusive competitive results (later workstreams).
  kind text not null check (kind in ('milestone', 'consistency', 'special', 'monthly_award', 'season_trophy', 'championship')),
  subject text not null check (subject in ('athlete', 'squad')),
  exclusive boolean not null default false,
  name text not null check (char_length(name) between 1 and 60),
  description text not null check (char_length(description) between 1 and 300),
  criteria jsonb not null default '{}' check (jsonb_typeof(criteria) = 'object'),
  criteria_version int not null default 1 check (criteria_version >= 1),
  -- A reference the app maps to artwork (illustrations come from the design work later).
  artwork text not null check (char_length(artwork) <= 80),
  sort int not null default 0,
  active boolean not null default true
);
comment on table public.achievement_definitions is
  'What can be earned (milestones, consistency, special, and later monthly awards and championships). Migrations only.';

alter table public.achievement_definitions enable row level security;
create policy "achievement_definitions: signed-in read" on public.achievement_definitions
  for select to authenticated using (true);
revoke all on public.achievement_definitions from anon, authenticated;
grant select on public.achievement_definitions to authenticated;

insert into public.achievement_definitions (key, kind, subject, name, description, criteria, artwork, sort) values
  ('workouts_1', 'milestone', 'athlete', 'First workout', 'Your first workout that counted for points.', '{"accepted_workouts": 1}', 'badge:workouts-1', 101),
  ('workouts_5', 'milestone', 'athlete', '5 workouts', 'Five workouts that counted for points.', '{"accepted_workouts": 5}', 'badge:workouts-5', 102),
  ('workouts_10', 'milestone', 'athlete', '10 workouts', 'Ten workouts that counted for points.', '{"accepted_workouts": 10}', 'badge:workouts-10', 103),
  ('workouts_25', 'milestone', 'athlete', '25 workouts', '25 workouts that counted for points.', '{"accepted_workouts": 25}', 'badge:workouts-25', 104),
  ('workouts_50', 'milestone', 'athlete', '50 workouts', '50 workouts that counted for points.', '{"accepted_workouts": 50}', 'badge:workouts-50', 105),
  ('workouts_100', 'milestone', 'athlete', '100 workouts', '100 workouts that counted for points.', '{"accepted_workouts": 100}', 'badge:workouts-100', 106),
  ('workouts_250', 'milestone', 'athlete', '250 workouts', '250 workouts that counted for points.', '{"accepted_workouts": 250}', 'badge:workouts-250', 107),
  ('workouts_500', 'milestone', 'athlete', '500 workouts', '500 workouts that counted for points.', '{"accepted_workouts": 500}', 'badge:workouts-500', 108),
  ('workouts_1000', 'milestone', 'athlete', '1,000 workouts', 'A thousand workouts that counted for points.', '{"accepted_workouts": 1000}', 'badge:workouts-1000', 109),
  ('streak_4', 'consistency', 'athlete', '4 weeks strong', 'At least two workouts a week, 4 weeks in a row.', '{"weeks_in_a_row": 4, "workouts_per_week": 2}', 'badge:streak-4', 201),
  ('streak_8', 'consistency', 'athlete', '8 weeks strong', 'At least two workouts a week, 8 weeks in a row.', '{"weeks_in_a_row": 8, "workouts_per_week": 2}', 'badge:streak-8', 202),
  ('streak_12', 'consistency', 'athlete', '12 weeks strong', 'At least two workouts a week, 12 weeks in a row.', '{"weeks_in_a_row": 12, "workouts_per_week": 2}', 'badge:streak-12', 203),
  ('streak_26', 'consistency', 'athlete', 'Half a year strong', 'At least two workouts a week, 26 weeks in a row.', '{"weeks_in_a_row": 26, "workouts_per_week": 2}', 'badge:streak-26', 204),
  ('streak_52', 'consistency', 'athlete', 'A year strong', 'At least two workouts a week, 52 weeks in a row.', '{"weeks_in_a_row": 52, "workouts_per_week": 2}', 'badge:streak-52', 205),
  ('streak_104', 'consistency', 'athlete', 'Two years strong', 'At least two workouts a week, 104 weeks in a row.', '{"weeks_in_a_row": 104, "workouts_per_week": 2}', 'badge:streak-104', 206),
  ('founding_athlete', 'special', 'athlete', 'Founding Athlete', 'One of the first athletes to complete a workout that counted for points on Squad Six.', '{"limit": 1000}', 'badge:founding-athlete', 1),
  ('squad_workouts_50', 'milestone', 'squad', '50 squad workouts', 'The squad''s members finished 50 workouts that counted, as this squad.', '{"accepted_workouts": 50}', 'badge:squad-workouts-50', 101),
  ('squad_workouts_100', 'milestone', 'squad', '100 squad workouts', 'The squad''s members finished 100 workouts that counted, as this squad.', '{"accepted_workouts": 100}', 'badge:squad-workouts-100', 102),
  ('squad_workouts_250', 'milestone', 'squad', '250 squad workouts', 'The squad''s members finished 250 workouts that counted, as this squad.', '{"accepted_workouts": 250}', 'badge:squad-workouts-250', 103),
  ('squad_workouts_500', 'milestone', 'squad', '500 squad workouts', 'The squad''s members finished 500 workouts that counted, as this squad.', '{"accepted_workouts": 500}', 'badge:squad-workouts-500', 104),
  ('squad_workouts_1000', 'milestone', 'squad', '1,000 squad workouts', 'The squad''s members finished a thousand workouts that counted, as this squad.', '{"accepted_workouts": 1000}', 'badge:squad-workouts-1000', 105);

-- 2. What was earned ------------------------------------------------------------------------------------
create table public.athlete_achievements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  definition_key text not null references public.achievement_definitions (key),
  criteria_version int not null,
  -- Unique per award: '<definition>:<user>' for one-off achievements; later '<definition>:<period>:<scope>:…'.
  award_key text not null unique check (char_length(award_key) <= 200),
  earned_at timestamptz not null,
  period_id text,
  scope text check (scope in ('squad', 'city', 'country')),
  city_id bigint,
  country_code text,
  -- The numbers behind it, as they were when it was earned (e.g. {"accepted_workouts": 10}).
  stats jsonb not null default '{}' check (jsonb_typeof(stats) = 'object'),
  -- Where it came from (e.g. the workout that reached it).
  source jsonb not null default '{}' check (jsonb_typeof(source) = 'object'),
  created_at timestamptz not null default now(),
  -- Set by an operator when an award was given in error (e.g. the workouts behind it were found to be fake).
  revoked_at timestamptz,
  revoked_reason text check (char_length(revoked_reason) <= 300)
);
create index athlete_achievements_user on public.athlete_achievements (user_id, earned_at desc);
create index athlete_achievements_definition on public.athlete_achievements (definition_key);
comment on table public.athlete_achievements is
  'Achievements athletes earned. Written by the server only (award_athlete_achievements); never by the app.';

create table public.squad_achievements (
  id uuid primary key default gen_random_uuid(),
  squad_id uuid not null references public.squads (id) on delete cascade,
  definition_key text not null references public.achievement_definitions (key),
  criteria_version int not null,
  award_key text not null unique check (char_length(award_key) <= 200),
  earned_at timestamptz not null,
  period_id text,
  scope text check (scope in ('city', 'country')),
  city_id bigint,
  country_code text,
  stats jsonb not null default '{}' check (jsonb_typeof(stats) = 'object'),
  source jsonb not null default '{}' check (jsonb_typeof(source) = 'object'),
  created_at timestamptz not null default now(),
  revoked_at timestamptz,
  revoked_reason text check (char_length(revoked_reason) <= 300)
);
create index squad_achievements_squad on public.squad_achievements (squad_id, earned_at desc);
comment on table public.squad_achievements is
  'Achievements squads earned. Written by the server only (award_squad_achievements); never by the app.';

-- 3. Privacy and the featured badge -----------------------------------------------------------------------
alter table public.profile_private add column hide_achievements boolean not null default false;
comment on column public.profile_private.hide_achievements is
  'Hide my trophy cabinet and featured badge from everyone else. Owner-editable.';
grant update (hide_achievements) on public.profile_private to authenticated;

alter table public.profiles add column featured_achievement_id uuid references public.athlete_achievements (id) on delete set null;
comment on column public.profiles.featured_achievement_id is
  'The one earned achievement shown next to the athlete''s name. Set with set_featured_achievement() only.';

-- Whether others may see this athlete's achievements (I always see mine).
create function public.achievements_visible(target uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select target = (select auth.uid())
      or ((select auth.uid()) is not null
          and not coalesce((select pp.hide_achievements from public.profile_private pp where pp.user_id = target), false));
$$;

alter table public.athlete_achievements enable row level security;
create policy "athlete_achievements: own, or visible and not revoked" on public.athlete_achievements
  for select to authenticated
  using (user_id = (select auth.uid()) or (revoked_at is null and public.achievements_visible(user_id)));
revoke all on public.athlete_achievements from anon, authenticated;
grant select on public.athlete_achievements to authenticated;

alter table public.squad_achievements enable row level security;
create policy "squad_achievements: signed-in read" on public.squad_achievements
  for select to authenticated using (revoked_at is null);
revoke all on public.squad_achievements from anon, authenticated;
grant select on public.squad_achievements to authenticated;

-- Shows one of my achievements next to my name (null shows none).
create function public.set_featured_achievement(achievement uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := public.require_user();
begin
  if achievement is not null and not exists (
    select 1 from public.athlete_achievements a where a.id = achievement and a.user_id = uid and a.revoked_at is null
  ) then
    raise exception 'achievement_not_found' using errcode = 'P0001';
  end if;
  update public.profiles set featured_achievement_id = achievement where id = uid;
end;
$$;
revoke all on function public.set_featured_achievement(uuid) from public, anon;
grant execute on function public.set_featured_achievement(uuid) to authenticated;

-- The featured badges of these athletes (at most 100), for showing next to names. Leaves out anyone who hides
-- their achievements and any award that was revoked.
create function public.featured_badges(ids uuid[])
returns table (user_id uuid, achievement_id uuid, definition_key text, name text, artwork text)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, a.id, d.key, d.name, d.artwork
  from public.profiles p
  join public.athlete_achievements a on a.id = p.featured_achievement_id and a.revoked_at is null
  join public.achievement_definitions d on d.key = a.definition_key
  where p.id = any ((coalesce(ids, '{}'::uuid[]))[1:100])
    and (select auth.uid()) is not null
    and public.achievements_visible(p.id);
$$;
revoke all on function public.featured_badges(uuid[]) from public, anon;
grant execute on function public.featured_badges(uuid[]) to authenticated;

-- 4. Awarding ---------------------------------------------------------------------------------------------
-- Everything an athlete has earned and doesn't have yet. Safe to run any number of times (unique award_key).
create function public.award_athlete_achievements(target uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  first_at timestamptz;
  founding public.achievement_definitions;
  given int;
begin
  if target is null then
    return;
  end if;

  -- Workout milestones: dated at the workout that reached the count.
  insert into public.athlete_achievements (user_id, definition_key, criteria_version, award_key, earned_at, stats, source)
  select target, d.key, d.criteria_version, d.key || ':' || target, w.done_at,
         jsonb_build_object('accepted_workouts', w.k), jsonb_build_object('session_id', w.id)
  from public.achievement_definitions d
  join (
    select s.id, coalesce(s.ended_at, s.started_at) as done_at, row_number() over (order by s.started_at, s.id) as k
    from public.workout_sessions s join public.workout_scores ws on ws.session_id = s.id
    where s.user_id = target and ws.status = 'accepted'
  ) w on w.k = (d.criteria ->> 'accepted_workouts')::int
  where d.active and d.subject = 'athlete' and d.kind = 'milestone'
  on conflict (award_key) do nothing;

  -- Consistency: weeks in a row (Monday to Sunday, home time zone) with at least N accepted workouts, dated at
  -- the workout that completed the week that reached the run.
  insert into public.athlete_achievements (user_id, definition_key, criteria_version, award_key, earned_at, stats, source)
  select target, d.key, d.criteria_version, d.key || ':' || target, r.done_at,
         jsonb_build_object('weeks_in_a_row', r.run_k, 'workouts_per_week', (d.criteria ->> 'workouts_per_week')::int, 'week_of', r.wk),
         '{}'::jsonb
  from public.achievement_definitions d
  cross join lateral (
    select x.wk, x.done_at, x.run_k
    from (
      select q.wk, q.done_at, row_number() over (partition by q.grp order by q.wk) as run_k
      from (
        select wk.wk, wk.done_at, wk.wk - (row_number() over (order by wk.wk) * 7)::int as grp
        from (
          select date_trunc('week', s.local_date)::date as wk,
                 (array_agg(coalesce(s.ended_at, s.started_at) order by s.started_at))[(d.criteria ->> 'workouts_per_week')::int] as done_at
          from public.workout_sessions s join public.workout_scores ws on ws.session_id = s.id
          where s.user_id = target and ws.status = 'accepted'
          group by 1
          having count(*) >= (d.criteria ->> 'workouts_per_week')::int
        ) wk
      ) q
    ) x
    where x.run_k = (d.criteria ->> 'weeks_in_a_row')::int
    order by x.wk
    limit 1
  ) r
  where d.active and d.subject = 'athlete' and d.kind = 'consistency'
  on conflict (award_key) do nothing;

  -- Founding Athlete: the first N athletes (criteria.limit) to complete a workout that counted. Numbered in
  -- the order they're given; one at a time, so the limit is never passed.
  select * into founding from public.achievement_definitions where key = 'founding_athlete' and active;
  if founding.key is not null and not exists (
    select 1 from public.athlete_achievements where award_key = 'founding_athlete:' || target
  ) then
    select min(coalesce(s.ended_at, s.started_at)) into first_at
    from public.workout_sessions s join public.workout_scores ws on ws.session_id = s.id
    where s.user_id = target and ws.status = 'accepted';
    if first_at is not null then
      perform pg_advisory_xact_lock(hashtextextended('achievement:founding_athlete', 0));
      select count(*) into given from public.athlete_achievements where definition_key = 'founding_athlete';
      if given < (founding.criteria ->> 'limit')::int then
        insert into public.athlete_achievements (user_id, definition_key, criteria_version, award_key, earned_at, stats)
        values (target, founding.key, founding.criteria_version, 'founding_athlete:' || target, first_at,
                jsonb_build_object('number', given + 1, 'limit', (founding.criteria ->> 'limit')::int))
        on conflict (award_key) do nothing;
      end if;
    end if;
  end if;
end;
$$;

-- Squad milestones: accepted workouts members did as this squad (the squad a workout was started in).
create function public.award_squad_achievements(target uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if target is null then
    return;
  end if;
  insert into public.squad_achievements (squad_id, definition_key, criteria_version, award_key, earned_at, stats, source)
  select target, d.key, d.criteria_version, d.key || ':' || target, w.done_at,
         jsonb_build_object('accepted_workouts', w.k), jsonb_build_object('session_id', w.id)
  from public.achievement_definitions d
  join (
    select s.id, coalesce(s.ended_at, s.started_at) as done_at, row_number() over (order by s.started_at, s.id) as k
    from public.workout_sessions s join public.workout_scores ws on ws.session_id = s.id
    where s.squad_id = target and ws.status = 'accepted'
  ) w on w.k = (d.criteria ->> 'accepted_workouts')::int
  where d.active and d.subject = 'squad' and d.kind = 'milestone'
  on conflict (award_key) do nothing;
end;
$$;

revoke all on function public.award_athlete_achievements(uuid), public.award_squad_achievements(uuid) from public, anon, authenticated;

-- When a workout is accepted (first scoring or a rescore), award what it completes.
create function public.achievements_on_score()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  s record;
begin
  select w.user_id, w.squad_id into s from public.workout_sessions w where w.id = new.session_id;
  -- Awarding never stops a workout from being scored: if it fails, the workout still counts, and anything
  -- missed is awarded the next time (awarding is idempotent and looks at every accepted workout).
  begin
    perform public.award_athlete_achievements(s.user_id);
    perform public.award_squad_achievements(s.squad_id);
  exception when others then
    raise warning 'achievements not awarded for session %: %', new.session_id, sqlerrm;
  end;
  return null;
end;
$$;
revoke all on function public.achievements_on_score() from public, anon, authenticated;

create trigger workout_scores_achievements
  after insert or update of status on public.workout_scores
  for each row when (new.status = 'accepted')
  execute function public.achievements_on_score();

-- 5. Progress toward the next ones (for the cabinet and the season card) ---------------------------------
-- My accepted workouts and my current run of weeks with at least two (this week counts once it has two; a
-- run that ended last week still counts until this week is over).
create function public.achievement_progress()
returns table (accepted_workouts int, weeks_in_a_row int)
language sql
stable
security definer
set search_path = ''
as $$
  with me as (select public.require_user_uid() as uid),
  accepted as (
    select s.local_date from public.workout_sessions s join public.workout_scores ws on ws.session_id = s.id
    where s.user_id = (select uid from me) and ws.status = 'accepted'
  ),
  weeks as (
    select date_trunc('week', local_date)::date as wk from accepted group by 1 having count(*) >= 2
  ),
  this_week as (select date_trunc('week', public.local_today((select uid from me)))::date as wk),
  runs as (
    select w.wk, w.wk - (row_number() over (order by w.wk) * 7)::int as grp from weeks w
  ),
  latest as (
    select r.grp, max(r.wk) as last_wk, count(*)::int as n from runs r group by r.grp order by max(r.wk) desc limit 1
  )
  select (select count(*)::int from accepted),
         coalesce((select l.n from latest l where l.last_wk >= (select wk from this_week) - 7), 0);
$$;
revoke all on function public.achievement_progress() from public, anon;
grant execute on function public.achievement_progress() to authenticated;

-- 6. Backfill: what existing athletes and squads already earned, in the order they first trained (so the
-- Founding Athlete numbers follow who came first).
do $$
declare
  r record;
begin
  for r in
    select s.user_id, min(coalesce(s.ended_at, s.started_at)) as first_at
    from public.workout_sessions s join public.workout_scores ws on ws.session_id = s.id
    where ws.status = 'accepted' and s.user_id is not null
    group by s.user_id order by 2, 1
  loop
    perform public.award_athlete_achievements(r.user_id);
  end loop;
  for r in
    select distinct s.squad_id from public.workout_sessions s join public.workout_scores ws on ws.session_id = s.id
    where ws.status = 'accepted' and s.squad_id is not null
  loop
    perform public.award_squad_achievements(r.squad_id);
  end loop;
end;
$$;
