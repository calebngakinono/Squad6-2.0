-- Fuel: personal progression XP for logging food consistently (approved by Caleb on 2026-12-08; see
-- docs/nutrition-proposal.md §3). It is never competitive: it doesn't touch points, the ledger, squad totals,
-- challenges or any leaderboard, because food logs are self-reported and can't be verified.
--
-- A day counts when it has at least 2 meals (each with at least one food) eaten at least 2 hours apart, all
-- logged by the end of the next day (UTC), so a week can't be filled in after the fact. 10 XP a counted day,
-- at most 5 counted days (50 XP) a Monday-to-Sunday week. Nothing depends on how much was eaten.
--
-- Worked out from the meals each time it is read, never stored: it can't be awarded twice, and deleting or
-- moving a meal changes it at once (no adjustments needed). Read-only; no new table.

create function public.my_fuel(season int)
returns table (week_start date, days int, xp int)
language sql
stable
security definer
set search_path = ''
as $$
  with counted as (
    select m.local_date
    from public.meals m
    where m.user_id = public.require_user_uid()
      and m.deleted_at is null
      and m.local_date between make_date(season, 1, 1) and make_date(season, 12, 31)
      and m.created_at < (m.local_date + 2)::timestamp at time zone 'UTC'
      and exists (select 1 from public.meal_items i where i.meal_id = m.id)
    group by m.local_date
    having count(*) >= 2 and max(m.eaten_at) - min(m.eaten_at) >= interval '2 hours'
  )
  select date_trunc('week', c.local_date)::date as week_start,
         least(count(*), 5)::int as days,
         (least(count(*), 5) * 10)::int as xp
  from counted c
  group by 1
  order by 1;
$$;

revoke all on function public.my_fuel(int) from public, anon, authenticated;
grant execute on function public.my_fuel(int) to authenticated;
