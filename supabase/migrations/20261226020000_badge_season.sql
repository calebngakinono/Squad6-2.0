-- A title belongs to the season it was won in, and a monthly award to its month: their pictures are drawn in that season.
-- The badge next to a name didn't say which one it was, so every title stood in winter there. Now it does.
-- Same as 20261219020000_achievements.sql, plus period_id. (A new column needs a new function. App versions already
-- installed call it the same way and leave the new column out.)
drop function public.featured_badges(uuid[]);

create function public.featured_badges(ids uuid[])
returns table (user_id uuid, achievement_id uuid, definition_key text, name text, artwork text, period_id text)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, a.id, d.key, d.name, d.artwork, a.period_id
  from public.profiles p
  join public.athlete_achievements a on a.id = p.featured_achievement_id and a.revoked_at is null
  join public.achievement_definitions d on d.key = a.definition_key
  where p.id = any ((coalesce(ids, '{}'::uuid[]))[1:100])
    and (select auth.uid()) is not null
    and public.achievements_visible(p.id);
$$;
revoke all on function public.featured_badges(uuid[]) from public, anon;
grant execute on function public.featured_badges(uuid[]) to authenticated;
