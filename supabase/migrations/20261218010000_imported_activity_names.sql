-- Imported workouts keep the activity their platform recognised (Caleb, 2026-12-17). A basketball game from
-- Apple Health used to read "Other workout"; now it reads "Basketball" wherever workouts are listed.
--
-- The scoring activity (workout_sessions.activity) does not change: it picks the scoring rules, and anything
-- without its own rules is still 'other'. What changes is the name shown:
--
--   platform_activity_types  provider + the platform's own code ('healthkit', 'basketball') → readable name.
--                            One list for every provider, so Health Connect's exercise types are added here.
--   workout_sessions.source_activity  the platform's code, as recorded (kept, never rewritten)
--   workout_sessions.activity_name    the readable name, or null when the platform said nothing more
--
-- Both are set by the server when a platform record is attached to an imported workout, or to a live workout
-- the athlete logged as "other". Nothing about points, verification or the original record changes.

create table public.platform_activity_types (
  provider text not null check (provider in ('healthkit', 'health_connect')),
  code text not null check (char_length(code) between 1 and 60),
  name text not null check (char_length(name) between 1 and 40),
  primary key (provider, code)
);

comment on table public.platform_activity_types is
  'Readable names for the activity types health platforms report. Changed by migrations only.';

alter table public.platform_activity_types enable row level security;
create policy "platform_activity_types: signed in can read"
  on public.platform_activity_types for select to authenticated using (true);
revoke all on public.platform_activity_types from anon, authenticated;
grant select on public.platform_activity_types to authenticated;

-- Apple HealthKit's HKWorkoutActivityType names, as @kingstinct/react-native-healthkit reports them.
insert into public.platform_activity_types (provider, code, name) values
  ('healthkit', 'americanFootball', 'American Football'),
  ('healthkit', 'archery', 'Archery'),
  ('healthkit', 'australianFootball', 'Australian Football'),
  ('healthkit', 'badminton', 'Badminton'),
  ('healthkit', 'baseball', 'Baseball'),
  ('healthkit', 'basketball', 'Basketball'),
  ('healthkit', 'bowling', 'Bowling'),
  ('healthkit', 'boxing', 'Boxing'),
  ('healthkit', 'climbing', 'Climbing'),
  ('healthkit', 'cricket', 'Cricket'),
  ('healthkit', 'crossTraining', 'Cross Training'),
  ('healthkit', 'curling', 'Curling'),
  ('healthkit', 'cycling', 'Cycling'),
  ('healthkit', 'dance', 'Dance'),
  ('healthkit', 'danceInspiredTraining', 'Dance'),
  ('healthkit', 'elliptical', 'Elliptical'),
  ('healthkit', 'equestrianSports', 'Equestrian'),
  ('healthkit', 'fencing', 'Fencing'),
  ('healthkit', 'fishing', 'Fishing'),
  ('healthkit', 'functionalStrengthTraining', 'Functional Strength Training'),
  ('healthkit', 'golf', 'Golf'),
  ('healthkit', 'gymnastics', 'Gymnastics'),
  ('healthkit', 'handball', 'Handball'),
  ('healthkit', 'hiking', 'Hiking'),
  ('healthkit', 'hockey', 'Hockey'),
  ('healthkit', 'hunting', 'Hunting'),
  ('healthkit', 'lacrosse', 'Lacrosse'),
  ('healthkit', 'martialArts', 'Martial Arts'),
  ('healthkit', 'mindAndBody', 'Mind and Body'),
  ('healthkit', 'mixedMetabolicCardioTraining', 'Mixed Cardio'),
  ('healthkit', 'paddleSports', 'Paddle Sports'),
  ('healthkit', 'play', 'Play'),
  ('healthkit', 'preparationAndRecovery', 'Recovery'),
  ('healthkit', 'racquetball', 'Racquetball'),
  ('healthkit', 'rowing', 'Rowing'),
  ('healthkit', 'rugby', 'Rugby'),
  ('healthkit', 'running', 'Run'),
  ('healthkit', 'sailing', 'Sailing'),
  ('healthkit', 'skatingSports', 'Skating'),
  ('healthkit', 'snowSports', 'Snow Sports'),
  ('healthkit', 'soccer', 'Soccer'),
  ('healthkit', 'softball', 'Softball'),
  ('healthkit', 'squash', 'Squash'),
  ('healthkit', 'stairClimbing', 'Stair Climbing'),
  ('healthkit', 'surfingSports', 'Surfing'),
  ('healthkit', 'swimming', 'Swim'),
  ('healthkit', 'tableTennis', 'Table Tennis'),
  ('healthkit', 'tennis', 'Tennis'),
  ('healthkit', 'trackAndField', 'Track and Field'),
  ('healthkit', 'traditionalStrengthTraining', 'Traditional Strength Training'),
  ('healthkit', 'volleyball', 'Volleyball'),
  ('healthkit', 'walking', 'Walk'),
  ('healthkit', 'waterFitness', 'Water Fitness'),
  ('healthkit', 'waterPolo', 'Water Polo'),
  ('healthkit', 'waterSports', 'Water Sports'),
  ('healthkit', 'wrestling', 'Wrestling'),
  ('healthkit', 'yoga', 'Yoga'),
  ('healthkit', 'barre', 'Barre'),
  ('healthkit', 'coreTraining', 'Core Training'),
  ('healthkit', 'crossCountrySkiing', 'Cross-Country Skiing'),
  ('healthkit', 'downhillSkiing', 'Downhill Skiing'),
  ('healthkit', 'flexibility', 'Flexibility'),
  ('healthkit', 'highIntensityIntervalTraining', 'HIIT'),
  ('healthkit', 'jumpRope', 'Jump Rope'),
  ('healthkit', 'kickboxing', 'Kickboxing'),
  ('healthkit', 'pilates', 'Pilates'),
  ('healthkit', 'snowboarding', 'Snowboarding'),
  ('healthkit', 'stairs', 'Stairs'),
  ('healthkit', 'stepTraining', 'Step Training'),
  ('healthkit', 'wheelchairWalkPace', 'Wheelchair Walk'),
  ('healthkit', 'wheelchairRunPace', 'Wheelchair Run'),
  ('healthkit', 'taiChi', 'Tai Chi'),
  ('healthkit', 'mixedCardio', 'Mixed Cardio'),
  ('healthkit', 'handCycling', 'Hand Cycling'),
  ('healthkit', 'discSports', 'Disc Sports'),
  ('healthkit', 'fitnessGaming', 'Fitness Gaming'),
  ('healthkit', 'cardioDance', 'Cardio Dance'),
  ('healthkit', 'socialDance', 'Social Dance'),
  ('healthkit', 'pickleball', 'Pickleball'),
  ('healthkit', 'cooldown', 'Cooldown'),
  ('healthkit', 'swimBikeRun', 'Multisport'),
  ('healthkit', 'transition', 'Transition'),
  ('healthkit', 'underwaterDiving', 'Diving');

alter table public.workout_sessions
  add column source_activity text check (char_length(source_activity) <= 60),
  add column activity_name text check (char_length(activity_name) <= 40);

comment on column public.workout_sessions.source_activity is
  'The activity type the health platform recorded (e.g. HealthKit basketball). Display only; scoring uses activity.';
comment on column public.workout_sessions.activity_name is
  'Readable name of source_activity (e.g. Basketball). Null: show the activity''s own label.';

-- A platform code as a readable name: the list above, else its words ("someNewSport" → "Some new sport").
create function public.platform_activity_name(provider text, code text)
returns text
language sql
stable
set search_path = ''
as $$
  select case
    when code is null or btrim(code) = '' or lower(code) = 'other' then null
    else coalesce(
      (select t.name from public.platform_activity_types t where t.provider = platform_activity_name.provider and t.code = platform_activity_name.code),
      left(initcap(regexp_replace(regexp_replace(code, '([a-z])([A-Z])', '\1 \2', 'g'), '_', ' ', 'g')), 40)) end;
$$;

-- When a platform record is attached: imported workouts, and live ones logged as "other", take its activity.
create function public.workout_name_from_evidence()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.workout_sessions w
     set source_activity = left(new.activity, 60),
         activity_name = public.platform_activity_name(new.provider, new.activity)
   where w.id = new.session_id
     and w.source_activity is null
     and new.activity is not null
     and (w.origin = 'imported' or w.activity = 'other');
  return null;
end;
$$;

create trigger workout_evidence_names_workout after insert on public.workout_evidence
  for each row execute function public.workout_name_from_evidence();

-- Workouts that already have a record.
update public.workout_sessions w
   set source_activity = left(e.activity, 60),
       activity_name = public.platform_activity_name(e.provider, e.activity)
  from public.workout_evidence e
 where e.session_id = w.id and e.activity is not null and w.source_activity is null
   and (w.origin = 'imported' or w.activity = 'other');

-- Teammates' activity shows the same name (summary only, as before). Recreated with one more column.
drop function public.squad_activity(int, int);
create function public.squad_activity(days int default 14, max_rows int default 100)
returns table (
  session_id uuid,
  user_id uuid,
  display_name text,
  activity text,
  local_date date,
  ended_at timestamptz,
  active_minutes int,
  status text,
  points int,
  is_me boolean,
  activity_name text
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  uid uuid := public.require_user_uid();
  mine uuid;
begin
  select m.squad_id into mine from public.squad_members m where m.user_id = uid and m.left_at is null;
  if mine is null then
    return;
  end if;

  return query
    select w.id, w.user_id, p.display_name, w.activity, w.local_date, w.ended_at,
           (coalesce(w.active_seconds, 0) / 60)::int,
           coalesce(s.status, 'submitted'),
           coalesce(s.total, 0),
           w.user_id = uid,
           w.activity_name
    from public.workout_sessions w
    join public.profiles p on p.id = w.user_id
    left join public.workout_scores s on s.session_id = w.id
    where w.squad_id = mine
      -- Current members only: someone who left takes their activity feed with them.
      and exists (select 1 from public.squad_members m where m.squad_id = mine and m.user_id = w.user_id and m.left_at is null)
      and w.state in ('submitted', 'accepted', 'needs_review', 'rejected')
      and w.ended_at > now() - make_interval(days => least(greatest(coalesce(days, 14), 1), 60))
    order by w.ended_at desc
    limit least(greatest(coalesce(max_rows, 100), 1), 200);
end;
$$;

revoke all on function public.squad_activity(int, int) from public, anon, authenticated;
grant execute on function public.squad_activity(int, int) to authenticated;
revoke all on function public.workout_name_from_evidence() from public, anon, authenticated;
