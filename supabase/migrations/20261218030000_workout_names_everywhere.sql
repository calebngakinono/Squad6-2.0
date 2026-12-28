-- One workout name everywhere (2026-12-18, docs/v2-roadmap.md §11).
--
-- A workout's name is `workout_sessions.activity_name` when it has one (Calisthenics, or the platform's name
-- for an import such as "Pickleball" or "Traditional Strength Training"), otherwise its activity ("Gym" for
-- strength). Squad activity, history and profiles already read it (20261218010000). This carries it into the
-- three places that still showed only the activity: the Social workout card, the squad chat workout card and
-- the push notifications for a counted workout.
--
-- Replaces functions in place (same signatures, no new versions alongside) and backfills existing cards, so
-- an earlier Calisthenics or imported workout reads the same in the feed as it does in history. The card's
-- new "name" key is optional: older app builds ignore it and keep showing the activity.

-- 1. Push notification wording ------------------------------------------------------------------------------

-- "a Gym workout", "a Calisthenics workout", "an Elliptical workout", "a run". Replaces the one-argument
-- version (dropped below) so there is still exactly one.
drop function public.notification_activity_words(text);
create function public.notification_activity_words(activity text, name text default null)
returns text language sql immutable set search_path = '' as $$
  select case
    when nullif(btrim(name), '') is not null then
      case when lower(left(btrim(name), 1)) in ('a', 'e', 'i', 'o', 'u') then 'an ' else 'a ' end
      || btrim(name)
      || case when lower(btrim(name)) ~ '(workout|session|training)$' then '' else ' workout' end
    else case activity when 'run' then 'a run' when 'walk' then 'a walk' when 'hike' then 'a hike' when 'cycle' then 'a ride'
      when 'swim' then 'a swim' when 'strength' then 'a Gym workout' when 'hiit' then 'a HIIT workout'
      when 'yoga' then 'a yoga session' when 'indoor_cardio' then 'a cardio session' else 'a workout' end
  end;
$$;
revoke all on function public.notification_activity_words(text, text) from public, anon, authenticated;

create or replace function public.notify_on_score()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  s public.workout_sessions;
  who text;
  squad_name text;
  m record;
begin
  if new.status <> 'accepted' or (tg_op = 'UPDATE' and old.status = 'accepted') or new.total <= 0 then
    return null;
  end if;
  select * into s from public.workout_sessions where id = new.session_id;
  if s.id is null or s.ended_at < now() - interval '2 days' then
    return null; -- old workouts rescored later don't make noise
  end if;
  perform public.enqueue_notification(s.user_id, 'scoring', 'Your workout is verified',
    format('You earned %s points for %s.', new.total, public.notification_activity_words(s.activity, s.activity_name)),
    '/past-workout/' || s.id, 'scoring:' || s.id);
  if s.squad_id is not null then
    select coalesce(nullif(btrim(p.display_name), ''), 'A teammate') into who from public.profiles p where p.id = s.user_id;
    select q.name into squad_name from public.squads q where q.id = s.squad_id;
    for m in select sm.user_id from public.squad_members sm
             where sm.squad_id = s.squad_id and sm.left_at is null and sm.user_id <> s.user_id loop
      perform public.enqueue_notification(m.user_id, 'squad_activity', squad_name,
        format('%s just finished %s and earned %s points.', who, public.notification_activity_words(s.activity, s.activity_name), new.total),
        '/squad', 'squad_activity:' || m.user_id || ':' || s.id);
    end loop;
  end if;
  return null;
end;
$$;

-- 2. Social workout card -------------------------------------------------------------------------------------

create or replace function public.share_workout_to_social(target uuid, body text default null, visibility text default 'everyone',
                                               include_distance boolean default false)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := public.require_user_uid();
  clean text := nullif(btrim(coalesce(share_workout_to_social.body, '')), '');
  s public.workout_sessions;
  sc public.workout_scores;
  dist numeric;
  squad uuid;
  new_id uuid;
begin
  select * into s from public.workout_sessions where id = target and user_id = uid;
  if s.id is null then
    raise exception 'workout_not_found' using errcode = 'P0001';
  end if;
  if s.state not in ('submitted', 'accepted', 'needs_review') then
    raise exception 'workout_not_finished' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.social_posts p where p.workout_session_id = s.id and p.deleted_at is null) then
    raise exception 'already_shared' using errcode = 'P0001';
  end if;
  squad := public.social_post_checks(uid, visibility, clean);
  select * into sc from public.workout_scores where session_id = s.id;
  if include_distance then
    select m.value into dist from public.workout_metrics m
      where m.session_id = s.id and m.metric = 'distance_m' and m.source in ('gps', 'healthkit', 'health_connect')
      order by (m.source = 'gps') desc limit 1;
  end if;
  insert into public.social_posts (author_id, kind, body, visibility, squad_id, city_id, workout_session_id, card)
  values (uid, 'workout', clean, visibility, squad, (select pr.city_id from public.profiles pr where pr.id = uid), s.id,
          jsonb_strip_nulls(jsonb_build_object(
            'activity', s.activity,
            'name', s.activity_name,
            'active_minutes', round(coalesce(s.active_seconds, 0) / 60.0),
            'local_date', s.local_date,
            'outcome', case when sc.status = 'accepted' then 'counted'
                            when sc.status = 'recorded' and cardinality(sc.categories) = 0 then 'unverified'
                            else 'other' end,
            'points', case when sc.status = 'accepted' then sc.total else 0 end,
            'distance_m', case when dist > 0 then round(dist) end)))
  returning id into new_id;
  return new_id;
end;
$$;

-- 3. Squad chat workout card ---------------------------------------------------------------------------------

create or replace function public.share_workout_to_squad(target uuid, body text default null)
returns public.squad_messages
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := public.require_user_uid();
  squad uuid := public.chat_my_squad();
  s public.workout_sessions;
  sc public.workout_scores;
  clean text := nullif(btrim(coalesce(share_workout_to_squad.body, '')), '');
  result public.squad_messages;
begin
  select * into s from public.workout_sessions where id = target and user_id = uid;
  if s.id is null then
    raise exception 'workout_not_found' using errcode = 'P0001';
  end if;
  if s.state not in ('submitted', 'accepted', 'needs_review') then
    raise exception 'workout_not_finished' using errcode = 'P0001';
  end if;
  if char_length(clean) > 2000 then
    raise exception 'message_too_long' using errcode = 'P0001';
  end if;
  perform public.chat_rate_limit(uid);
  select * into sc from public.workout_scores where session_id = s.id;

  insert into public.squad_messages (squad_id, user_id, kind, body, workout_session_id, workout)
  values (squad, uid, 'workout', clean, s.id, jsonb_strip_nulls(jsonb_build_object(
    'activity', s.activity,
    'name', s.activity_name,
    'active_minutes', round(coalesce(s.active_seconds, 0) / 60.0),
    'local_date', s.local_date,
    -- counted (points from the scorer), unverified (timer only), or other (in review, not scored, ...)
    'outcome', case when sc.status = 'accepted' then 'counted'
                    when sc.status = 'recorded' and cardinality(sc.categories) = 0 then 'unverified'
                    else 'other' end,
    'points', case when sc.status = 'accepted' then sc.total else 0 end)))
  returning * into result;
  return result;
end;
$$;

-- 4. Backfill the cards already posted (not removed ones: moderation empties those) -------------------------

update public.social_posts p
   set card = p.card || jsonb_build_object('name', s.activity_name)
  from public.workout_sessions s
 where p.kind = 'workout' and p.workout_session_id = s.id and s.activity_name is not null
   and p.card is not null and p.card ? 'activity' and not p.card ? 'name';

update public.squad_messages m
   set workout = m.workout || jsonb_build_object('name', s.activity_name)
  from public.workout_sessions s
 where m.kind = 'workout' and m.workout_session_id = s.id and s.activity_name is not null
   and m.workout ? 'activity' and not m.workout ? 'name' and m.deleted_at is null;
