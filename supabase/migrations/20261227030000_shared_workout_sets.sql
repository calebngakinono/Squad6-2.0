-- A shared workout draws its own mountains (2026-12-27).
--
-- The picture somebody sends to other apps shows a range of its own: a mountain for every exercise, as high as it has sets. In a
-- post and in the squad's chat the same workout had only the picture of the season, like everybody else's, because the card the
-- server writes doesn't say how many sets there were. Now it does: "sets": [4, 4, 3], one number for each exercise in the order
-- they were done. Which exercises they were, their weights and their repetitions stay with the athlete.
--
-- Cards that are out already stay as they are: whoever shared them didn't know about this. The two functions are those from
-- 20261218030000_workout_names_everywhere.sql with that one line more.

-- 1. How many sets each exercise of a workout has ------------------------------------------------------------

create function public.shared_sets(target uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  -- The same way the app groups them: by name, whatever its case. Null without any, so the card leaves it out.
  select jsonb_agg(e.sets order by e.started, e.name)
  from (select lower(btrim(x.exercise)) as name, count(*) as sets, min(x.effective_at) as started
        from public.strength_sets x
        where x.session_id = target and x.deleted_at is null
        group by 1
        order by started, name
        limit 30) e;
$$;
-- Only for the two functions below, which check whose workout it is.
revoke execute on function public.shared_sets(uuid) from public, anon, authenticated;

-- 2. In a post -----------------------------------------------------------------------------------------------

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
            'sets', public.shared_sets(s.id),
            'distance_m', case when dist > 0 then round(dist) end)))
  returning id into new_id;
  return new_id;
end;
$$;

-- 3. In the squad's chat ------------------------------------------------------------------------------------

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
    'points', case when sc.status = 'accepted' then sc.total else 0 end,
    'sets', public.shared_sets(s.id))))
  returning * into result;
  return result;
end;
$$;
