-- Sharing an achievement on Social (2026-12-26). Adds two columns, one function and one trigger. Nothing that exists changes.
--
-- An athlete can post an achievement of their own, or one of the squad they are in. As with a workout, the card is built here
-- from the record (what it is, its artwork, when and where it was earned), never from what the phone sends, and the same person
-- can post each of them once. The numbers behind it stay on the achievement's own page, where hiding achievements still counts.
--
-- These posts have the kind 'achievement', like a challenge tier, with another card. A version of the app that doesn't know the
-- card yet shows the post's words.

-- 1. What a post shows ------------------------------------------------------------------------------------
alter table public.social_posts
  add column athlete_achievement_id uuid references public.athlete_achievements (id) on delete set null,
  add column squad_achievement_id uuid references public.squad_achievements (id) on delete set null;

create unique index social_posts_one_athlete_achievement on public.social_posts (athlete_achievement_id)
  where (athlete_achievement_id is not null and deleted_at is null);
-- Everybody in a squad can post what it won.
create unique index social_posts_one_squad_achievement on public.social_posts (squad_achievement_id, author_id)
  where (squad_achievement_id is not null and deleted_at is null);

-- 2. Sharing one ------------------------------------------------------------------------------------------
-- Errors (P0001): achievement_not_found (not mine, not my squad's, or taken back), already_shared, and those of
-- social_post_checks.
create function public.share_achievement_to_social(target uuid, body text default null, visibility text default 'everyone')
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := public.require_user_uid();
  clean text := nullif(btrim(coalesce(share_achievement_to_social.body, '')), '');
  a record;
  squad uuid;
  new_id uuid;
begin
  select x.*, d.name, d.artwork into a
  from (
    select mine.id, mine.definition_key, mine.earned_at, mine.period_id, mine.stats, null::uuid as won_by, null::text as won_by_name
    from public.athlete_achievements mine
    where mine.id = target and mine.user_id = uid and mine.revoked_at is null
    union all
    select ours.id, ours.definition_key, ours.earned_at, ours.period_id, ours.stats, s.id, s.name
    from public.squad_achievements ours
    join public.squads s on s.id = ours.squad_id
    where ours.id = target and ours.squad_id = public.my_current_squad() and ours.revoked_at is null
  ) x
  join public.achievement_definitions d on d.key = x.definition_key;
  if a.id is null then
    raise exception 'achievement_not_found' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.social_posts p
             where p.author_id = uid and p.deleted_at is null and (p.athlete_achievement_id = a.id or p.squad_achievement_id = a.id)) then
    raise exception 'already_shared' using errcode = 'P0001';
  end if;
  squad := public.social_post_checks(uid, visibility, clean);
  insert into public.social_posts (author_id, kind, body, visibility, squad_id, city_id, athlete_achievement_id, squad_achievement_id, card)
  values (uid, 'achievement', clean, visibility, squad, (select pr.city_id from public.profiles pr where pr.id = uid),
          case when a.won_by is null then a.id end,
          case when a.won_by is not null then a.id end,
          jsonb_strip_nulls(jsonb_build_object(
            'achievement', a.id,
            'name', a.name,
            'artwork', a.artwork,
            'earned_at', a.earned_at,
            'period_id', a.period_id,
            'place', a.stats -> 'place',
            'number', a.stats -> 'number',
            'squad', case when a.won_by is not null then jsonb_build_object('id', a.won_by, 'name', a.won_by_name) end)))
  returning id into new_id;
  return new_id;
end;
$$;
revoke all on function public.share_achievement_to_social(uuid, text, text) from public, anon, authenticated;
grant execute on function public.share_achievement_to_social(uuid, text, text) to authenticated;

-- 3. Taking one back --------------------------------------------------------------------------------------
-- An achievement that was given in error is no longer shown off: its posts are deleted the way their author would do it.
create function public.delete_posts_of_revoked_achievement()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  update public.social_posts p
    set deleted_at = now(), body = null, card = null
    where p.deleted_at is null and (p.athlete_achievement_id = new.id or p.squad_achievement_id = new.id);
  return null;
end;
$$;
revoke all on function public.delete_posts_of_revoked_achievement() from public, anon, authenticated;

create trigger athlete_achievements_revoked after update of revoked_at on public.athlete_achievements
  for each row when (old.revoked_at is null and new.revoked_at is not null) execute function public.delete_posts_of_revoked_achievement();
create trigger squad_achievements_revoked after update of revoked_at on public.squad_achievements
  for each row when (old.revoked_at is null and new.revoked_at is not null) execute function public.delete_posts_of_revoked_achievement();
