-- Sharing a season on Social (2026-12-26). Adds one function and one index, and changes what happens to posts when an award is
-- taken back. No table, no points and no scoring rule change.
--
-- An athlete can post a season of their own, or one of the squad they are in. As with a workout, the card is built here from the
-- record, never from what the phone sends: the phone only says what of it to show. How the season looked goes with every post,
-- as heights: each week in percent of the best one. How many workouts that were is only there when it was chosen, like everything
-- else.
--
-- These posts have the kind 'achievement', with a card of their own (`season`). A version of the app that doesn't know the card yet
-- shows the post's words.

-- 1. One post for a season --------------------------------------------------------------------------------
-- One while it runs and one when it is over, for an athlete's own season and for their squad's.
create unique index social_posts_one_season on public.social_posts
  (author_id, (card ->> 'season'), (coalesce(card -> 'squad' ->> 'id', '')), (card ? 'running'))
  where (card ? 'season' and deleted_at is null);

-- 2. Sharing one ------------------------------------------------------------------------------------------
-- `show`: up to three numbers (workouts, points, minutes, days, athletes, best), and city, country and activity. A season of
-- practice has no places. `awards`: which of the titles and monthly awards that were won in it, in the order of the card.
-- Errors (P0001): invalid_period, no_squad, nothing_to_share (no workout that counted), invalid_choice, achievement_not_found (not
-- mine, not my squad's, not of this season, or taken back), already_shared, and those of social_post_checks.
create function public.share_season_to_social(season text, show text[] default '{}', awards uuid[] default '{}',
                                              of_squad boolean default false, body text default null,
                                              visibility text default 'everyone')
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := public.require_user_uid();
  clean text := nullif(btrim(coalesce(share_season_to_social.body, '')), '');
  chosen text[] := coalesce(show, '{}');
  wanted uuid[] := coalesce(awards, '{}');
  r jsonb;
  best int;
  bounds record;
  titles jsonb;
  made jsonb;
  squad uuid;
  new_id uuid;
begin
  if of_squad then
    select to_jsonb(x) into r from public.squad_season_recap(share_season_to_social.season) x;
  else
    select to_jsonb(x) into r from public.season_recap(share_season_to_social.season) x;
  end if;
  if (r ->> 'workouts')::int = 0 then
    raise exception 'nothing_to_share' using errcode = 'P0001';
  end if;
  if not chosen <@ array['workouts', 'points', 'minutes', 'days', 'athletes', 'best', 'city', 'country', 'activity']
     or (select count(distinct c) from unnest(chosen) c where c not in ('city', 'country', 'activity')) > 3
     or (chosen && array['city', 'country']
         and not exists (select 1 from public.competition_periods p where p.id = r ->> 'period_id' and p.ranked)) then
    raise exception 'invalid_choice' using errcode = 'P0001';
  end if;

  select * into bounds from public.period_bounds(r ->> 'period_id');
  select jsonb_agg(jsonb_build_object('id', a.id, 'name', d.name, 'artwork', d.artwork) order by array_position(wanted, a.id)) into titles
  from (
    select mine.id, mine.definition_key, mine.period_id
    from public.athlete_achievements mine
    where not of_squad and mine.user_id = uid and mine.id = any (wanted) and mine.revoked_at is null
    union all
    select ours.id, ours.definition_key, ours.period_id
    from public.squad_achievements ours
    where of_squad and ours.squad_id = (r ->> 'squad_id')::uuid and ours.id = any (wanted) and ours.revoked_at is null
  ) a
  join public.achievement_definitions d on d.key = a.definition_key
  where a.period_id is not null
    and (select b.starts_on from public.period_bounds(a.period_id) b) between bounds.starts_on and bounds.ends_on;
  if coalesce(jsonb_array_length(titles), 0) <> cardinality(wanted) then
    raise exception 'achievement_not_found' using errcode = 'P0001';
  end if;

  best := (select max(w.k::int) from jsonb_array_elements_text(r -> 'by_week') w(k));
  made := jsonb_strip_nulls(jsonb_build_object(
    'season', r -> 'period_id',
    'running', case when r ->> 'status' = 'running' then true end,
    -- Three workouts make a week as high as it can be, and a better week raises the measure for all (features/recaps/range.ts).
    'heights', (select jsonb_agg(round(100.0 * w.k::int / greatest(3, best)) order by w.i)
                from jsonb_array_elements_text(r -> 'by_week') with ordinality w(k, i)),
    'workouts', case when 'workouts' = any (chosen) then r -> 'workouts' end,
    'points', case when 'points' = any (chosen) then r -> 'points' end,
    'minutes', case when 'minutes' = any (chosen) then r -> 'active_minutes' end,
    'days', case when 'days' = any (chosen) then r -> 'active_days' end,
    'athletes', case when 'athletes' = any (chosen) then r -> 'active_members' end,
    'best', case when 'best' = any (chosen) then best end,
    'titles', titles,
    'city', case when 'city' = any (chosen) and r ->> 'city_rank' is not null
                 then jsonb_build_object('name', r -> 'city', 'rank', r -> 'city_rank', 'of', r -> 'city_ranked') end,
    'country', case when 'country' = any (chosen) and r ->> 'country_rank' is not null
                    then jsonb_build_object('name', r -> 'country', 'rank', r -> 'country_rank', 'of', r -> 'country_ranked') end,
    'activity', case when 'activity' = any (chosen) and r ->> 'top_activity' is not null
                     then jsonb_build_object('key', r -> 'top_activity', 'name', r -> 'top_activity_name') end,
    'squad', case when of_squad then jsonb_build_object('id', r -> 'squad_id', 'name', r -> 'squad_name') end));

  if exists (select 1 from public.social_posts p
             where p.author_id = uid and p.card ? 'season' and p.deleted_at is null
               and p.card ->> 'season' = made ->> 'season' and (p.card ? 'running') = (made ? 'running')
               and coalesce(p.card -> 'squad' ->> 'id', '') = coalesce(made -> 'squad' ->> 'id', '')) then
    raise exception 'already_shared' using errcode = 'P0001';
  end if;
  squad := public.social_post_checks(uid, visibility, clean);
  insert into public.social_posts (author_id, kind, body, visibility, squad_id, city_id, card)
  values (uid, 'achievement', clean, visibility, squad, (select pr.city_id from public.profiles pr where pr.id = uid), made)
  returning id into new_id;
  return new_id;
end;
$$;
revoke all on function public.share_season_to_social(text, text[], uuid[], boolean, text, text) from public, anon, authenticated;
grant execute on function public.share_season_to_social(text, text[], uuid[], boolean, text, text) to authenticated;

-- 3. Taking an award back ---------------------------------------------------------------------------------
-- As before, the posts that show it are deleted. A season it was one part of stays, without it.
create or replace function public.delete_posts_of_revoked_achievement()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  update public.social_posts p
    set deleted_at = now(), body = null, card = null
    where p.deleted_at is null and (p.athlete_achievement_id = new.id or p.squad_achievement_id = new.id);
  update public.social_posts p
    set card = jsonb_set(p.card, '{titles}', coalesce(
      (select jsonb_agg(t.title order by t.i) from jsonb_array_elements(p.card -> 'titles') with ordinality t(title, i)
       where t.title ->> 'id' <> new.id::text), '[]'))
    where p.card ? 'season' and p.deleted_at is null
      and p.card -> 'titles' @> jsonb_build_array(jsonb_build_object('id', new.id));
  return null;
end;
$$;
