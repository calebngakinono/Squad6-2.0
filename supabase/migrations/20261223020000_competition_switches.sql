-- Four switches instead of one (scoring v2, 2026-12-23). Until now, switching points on also started official boards,
-- monthly awards and championships. Each is now its own decision, and each starts off:
--
--   points              scoring_rule_versions.active_from as before, plus points_paused: a real pause. While paused, nothing
--                       is scored under any version; the days wait in scoring_waiting_days until a person decides.
--   ranked play         ranked_from: periods starting on or after that day are official. Others are practice.
--   titles              titles_from: monthly awards and championships are given for periods from that day.
--   sponsored rewards   can't be switched on. That needs a new, reviewed migration.
--   long-day points     second_tier_enabled: allows a rule version that pays for minutes 60 to 120. None does.
--
-- Whether a period is ranked and gives titles is fixed before it starts. Changing a switch never touches a period that
-- is running or over, so a practice season can't become official halfway.
--
-- On existing data: periods that already started and hold points stay as they are (ranked, with titles). Everything else
-- becomes practice until an operator says otherwise. No points, awards or standings are changed.

-- 1. The switches ---------------------------------------------------------------------------------------------------------
create table public.competition_settings (
  id boolean primary key default true check (id),
  points_paused boolean not null default false,
  ranked_from date,
  titles_from date check (titles_from is null or titles_from >= ranked_from),
  sponsored_enabled boolean not null default false check (not sponsored_enabled),
  second_tier_enabled boolean not null default false,
  updated_at timestamptz not null default now(),
  check (titles_from is null or ranked_from is not null)
);
comment on table public.competition_settings is
  'One row: the competition switches. Changed only with set_competition_switch(). The app reads the outcome from competition_now().';
insert into public.competition_settings (id) values (true);

create table public.competition_settings_log (
  id bigint generated always as identity primary key,
  name text not null,
  old_value text,
  new_value text,
  reason text not null check (char_length(btrim(reason)) > 0),
  changed_by text not null check (char_length(btrim(changed_by)) > 0),
  created_at timestamptz not null default now()
);
comment on table public.competition_settings_log is 'Every change of a competition switch: what, when, who and why. Operators only.';

-- Days that would have been scored during a pause. One row per athlete and day.
create table public.scoring_waiting_days (
  user_id uuid not null references public.profiles (id) on delete cascade,
  local_date date not null,
  waiting_since timestamptz not null default now(),
  resolved_at timestamptz,
  paid boolean,
  primary key (user_id, local_date),
  check ((resolved_at is null) = (paid is null))
);
create index scoring_waiting_days_open on public.scoring_waiting_days (local_date) where resolved_at is null;
comment on table public.scoring_waiting_days is
  'Days asked to be scored while points were paused. release_waiting_days() pays them or leaves them unpaid for good.';

alter table public.competition_settings enable row level security;
alter table public.competition_settings_log enable row level security;
alter table public.scoring_waiting_days enable row level security;
revoke all on public.competition_settings, public.competition_settings_log, public.scoring_waiting_days from anon, authenticated;

create function public.competition_settings_log_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'log_is_append_only' using errcode = 'P0001';
end;
$$;
create trigger competition_settings_log_guard before update or delete on public.competition_settings_log
  for each row execute function public.competition_settings_log_guard();

alter table public.competition_periods
  add column ranked boolean not null default false,
  add column titles boolean not null default false,
  add constraint competition_periods_titles_need_ranked check (ranked or not titles);
comment on column public.competition_periods.ranked is 'Official, or practice (false). Fixed before the period starts.';
comment on column public.competition_periods.titles is 'Whether closing it gives monthly awards or championships.';

-- What is already under way keeps today's behaviour.
update public.competition_periods p set ranked = true, titles = true
where p.starts_on <= (now() at time zone 'Etc/GMT-14')::date
  and exists (select 1 from public.points_ledger l where l.local_date between p.starts_on and p.ends_on);

-- name: points_paused, second_tier_enabled ('true' or 'false'); ranked_from, titles_from (a date ahead, or null for off).
create function public.set_competition_switch(name text, value text, reason text, changed_by text)
returns void
language plpgsql
set search_path = ''
as $$
declare
  cs public.competition_settings;
  before text;
  day date;
  today date := (now() at time zone 'Etc/GMT-14')::date;  -- the latest date anywhere
begin
  if char_length(btrim(coalesce(reason, ''))) = 0 or char_length(btrim(coalesce(changed_by, ''))) = 0 then
    raise exception 'reason_required' using errcode = 'P0001';
  end if;
  select * into cs from public.competition_settings for update;

  if name in ('points_paused', 'second_tier_enabled') then
    if value is null or value not in ('true', 'false') then
      raise exception 'invalid_value' using errcode = 'P0001';
    end if;
  elsif name in ('ranked_from', 'titles_from') then
    begin
      day := value::date;
    exception when others then
      raise exception 'invalid_value' using errcode = 'P0001';
    end;
    if day <= today then
      raise exception 'date_must_be_ahead' using errcode = 'P0001';
    end if;
  elsif name = 'sponsored_enabled' then
    raise exception 'needs_a_migration' using errcode = 'P0001';
  else
    raise exception 'unknown_switch' using errcode = 'P0001';
  end if;

  if name = 'points_paused' then
    before := cs.points_paused::text;
    cs.points_paused := value::boolean;
  elsif name = 'second_tier_enabled' then
    before := cs.second_tier_enabled::text;
    cs.second_tier_enabled := value::boolean;
    if not cs.second_tier_enabled
       and exists (select 1 from public.scoring_rule_versions v where (v.config ->> 'second_tier_max')::numeric > 0) then
      raise exception 'rule_version_in_use' using errcode = 'P0001';
    end if;
  elsif name = 'ranked_from' then
    before := cs.ranked_from::text;
    cs.ranked_from := day;
    if day is not null and not exists (select 1 from public.scoring_rule_versions v where v.active_from <= day::timestamptz) then
      raise exception 'scoring_is_off' using errcode = 'P0001';
    end if;
  else
    before := cs.titles_from::text;
    cs.titles_from := day;
  end if;
  if cs.titles_from is not null and (cs.ranked_from is null or cs.titles_from < cs.ranked_from) then
    raise exception 'titles_need_ranked_play' using errcode = 'P0001';
  end if;

  update public.competition_settings set
    points_paused = cs.points_paused, second_tier_enabled = cs.second_tier_enabled,
    ranked_from = cs.ranked_from, titles_from = cs.titles_from, updated_at = now();
  insert into public.competition_settings_log (name, old_value, new_value, reason, changed_by)
  values (set_competition_switch.name, before, value, btrim(set_competition_switch.reason), btrim(set_competition_switch.changed_by));

  -- Only periods still to come. One that has started, anywhere, keeps what it started with.
  if name in ('ranked_from', 'titles_from') then
    update public.competition_periods p set
      ranked = coalesce(p.starts_on >= cs.ranked_from, false), titles = coalesce(p.starts_on >= cs.titles_from, false)
    where p.starts_on > today;
  end if;
end;
$$;

-- Same as 20261217020000_four_seasons.sql, plus the two switches for the periods it adds.
create or replace function public.ensure_competition_periods(through date default ((now() AT TIME ZONE 'UTC'::text))::date)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  added int := 0;
  n int;
  last_day date := public.season_end_of(public.season_end_of(through) + 1);
begin
  insert into public.competition_periods (id, kind, season_type, year, starts_on, ends_on, ranked, titles)
  select public.month_id_of(m::date), 'month', null, extract(year from m)::int, m::date,
         (m + interval '1 month')::date - 1,
         coalesce(m::date >= cs.ranked_from, false), coalesce(m::date >= cs.titles_from, false)
  from generate_series(date '2025-12-01', last_day, interval '1 month') m cross join public.competition_settings cs
  on conflict (id) do nothing;
  get diagnostics n = row_count;
  added := added + n;

  insert into public.competition_periods (id, kind, season_type, year, starts_on, ends_on, ranked, titles)
  select public.season_id_of(s::date), 'season', public.season_type_of(s::date), public.season_year_of(s::date),
         s::date, public.season_end_of(s::date),
         coalesce(s::date >= cs.ranked_from, false), coalesce(s::date >= cs.titles_from, false)
  from generate_series(date '2025-12-01', last_day, interval '3 months') s cross join public.competition_settings cs
  on conflict (id) do nothing;
  get diagnostics n = row_count;
  return added + n;
end;
$$;

-- 2. The pause ------------------------------------------------------------------------------------------------------------------
create function public.has_waiting_days(first_day date, last_day date)
returns boolean
language sql
stable
set search_path = ''
as $$
  select exists (select 1 from public.scoring_waiting_days w where w.resolved_at is null and w.local_date between first_day and last_day)
$$;

-- Same as 20261223010000_scoring_one_history.sql, plus the pause. A day that waited stays unscored after the pause until
-- it is released, so switching points back on never pays for the past by itself.
create or replace function public.score_day(target_user uuid, target_date date)
returns void
language plpgsql
set search_path = ''
as $$
declare
  closed_at timestamptz;
begin
  select p.finalized_at into closed_at from public.competition_periods p
    where p.id = public.season_id_of(target_date) for share;
  if closed_at is not null or public.challenge_active_rule() is null then
    return;
  end if;
  -- The scorer's own lock, taken before looking: a day being released can't miss a workout that is finishing now.
  perform pg_advisory_xact_lock(hashtextextended('score:' || target_user::text, 0));
  if (select cs.points_paused from public.competition_settings cs) then
    insert into public.scoring_waiting_days as w (user_id, local_date) values (target_user, target_date)
    on conflict (user_id, local_date) do update set waiting_since = now(), resolved_at = null, paid = null
      where w.paid;  -- paid before an earlier pause: waits again. One left unpaid stays that way.
    return;
  end if;
  if exists (select 1 from public.scoring_waiting_days w
             where w.user_id = target_user and w.local_date = target_date and w.paid is not true) then
    return;
  end if;
  perform public.score_workouts_of_day(target_user, target_date);
  perform public.challenge_evaluate(target_user, target_date);
end;
$$;

-- Pays the days that waited, as if there had been no pause, or leaves them unpaid for good. Oldest first, in batches:
-- run it again until it returns 0.
create function public.release_waiting_days(pay boolean, reason text, changed_by text, max_days int default 1000)
returns int
language plpgsql
set search_path = ''
as $$
declare
  d record;
  n int := 0;
begin
  if pay is null or char_length(btrim(coalesce(reason, ''))) = 0 or char_length(btrim(coalesce(changed_by, ''))) = 0 then
    raise exception 'reason_required' using errcode = 'P0001';
  end if;
  -- Held until the end, so a new pause can't start in the middle.
  if (select cs.points_paused from public.competition_settings cs for share) then
    raise exception 'points_are_paused' using errcode = 'P0001';
  end if;
  for d in
    select w.user_id, w.local_date from public.scoring_waiting_days w
    where w.resolved_at is null order by w.local_date, w.user_id limit max_days for update skip locked
  loop
    update public.scoring_waiting_days w set resolved_at = now(), paid = pay
      where w.user_id = d.user_id and w.local_date = d.local_date;
    if pay then
      perform public.score_day(d.user_id, d.local_date);
    end if;
    n := n + 1;
  end loop;
  if n > 0 then
    insert into public.competition_settings_log (name, new_value, reason, changed_by)
    values ('waiting_days', format('%s %s', n, case when pay then 'paid' else 'left unpaid' end),
            btrim(release_waiting_days.reason), btrim(release_waiting_days.changed_by));
  end if;
  return n;
end;
$$;

-- Same as 20261223010000_scoring_one_history.sql, plus the switch for the extra points of a long day.
create or replace function public.scoring_rule_versions_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  in_use boolean := tg_op = 'UPDATE' and (
    exists (select 1 from public.workout_scores ws where ws.rule_version = new.version)
    or exists (select 1 from public.points_ledger l where l.rule_version = new.version));
begin
  if (new.config ->> 'second_tier_max')::numeric > 0
     and not (select cs.second_tier_enabled from public.competition_settings cs) then
    raise exception 'second_tier_is_off' using errcode = 'P0001';
  end if;
  if in_use and new.config is distinct from old.config then
    raise exception 'rule_version_in_use' using errcode = 'P0001';
  end if;
  if tg_op = 'UPDATE' and new.active_from is not distinct from old.active_from then
    return new;
  end if;
  if new.active_from is null then
    if tg_op = 'UPDATE' and old.active_from <= now()
       and exists (select 1 from public.scoring_rule_versions v where v.version <> new.version and v.active_from <= now()) then
      raise exception 'older_version_would_take_over' using errcode = 'P0001';
    end if;
    return new;
  end if;
  if in_use and old.active_from is not null then
    raise exception 'rule_version_in_use' using errcode = 'P0001';
  end if;
  if new.active_from < now() and exists (
    select 1 from public.workout_sessions s
    where s.started_at >= new.active_from and s.started_at < now() and s.state not in ('abandoned', 'expired')
  ) then
    raise exception 'start_is_in_the_past' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

-- 3. Closing a period: freeze always, titles only where they are on ---------------------------------------------------------------------
-- Same as 20261219040000_monthly_awards.sql, plus: it waits for paused days, and gives awards only with titles on.
create or replace function public.finalize_month(target text, announce boolean default true)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  per public.competition_periods;
  prev text;
  final_at timestamptz;
  given int := 0;
  n int;
  note record;
begin
  perform public.ensure_competition_periods();
  select * into per from public.competition_periods p where p.id = target and p.kind = 'month' for update;
  if per.id is null then
    raise exception 'invalid_period' using errcode = 'P0001';
  end if;
  if per.finalized_at is not null then
    return 0;
  end if;
  final_at := public.period_final_at(per.id);
  if now() < final_at then
    raise exception 'period_not_over' using errcode = 'P0001';
  end if;
  if public.has_waiting_days(per.starts_on, per.ends_on) then
    raise exception 'days_are_waiting' using errcode = 'P0001';
  end if;
  if not per.titles then
    update public.competition_periods set finalized_at = now() where id = per.id;
    return 0;
  end if;
  prev := public.month_id_of(per.starts_on - 1);

  -- Exclusive athlete awards, per city and per country.
  insert into public.athlete_achievements (user_id, definition_key, criteria_version, award_key, earned_at, period_id,
                                           scope, city_id, country_code, stats, source)
  with pts as (
    select l.user_id, sum(l.points)::bigint as points, max(l.local_date) as last_day
    from public.points_ledger l where l.user_id is not null and l.month_id = per.id group by l.user_id
  ),
  athletes as (
    select p.user_id, p.points, p.last_day,
           coalesce((select sum(l.points) from public.points_ledger l where l.user_id = p.user_id and l.month_id = prev), 0)::bigint as prev_points,
           (select count(distinct s.local_date) from public.workout_sessions s join public.workout_scores ws on ws.session_id = s.id
             where s.user_id = p.user_id and ws.status = 'accepted' and s.local_date between per.starts_on and per.ends_on)::int as active_days,
           (select min(s.local_date) from public.workout_sessions s join public.workout_scores ws on ws.session_id = s.id
             where s.user_id = p.user_id and ws.status = 'accepted') between per.starts_on and per.ends_on as rookie,
           c.id as city_id, c.name as city_name, c.country_code, c.country as country_name
    from pts p
    join public.profiles pr on pr.id = p.user_id
    left join public.profile_private x on x.user_id = p.user_id
    left join public.cities c on c.id = public.athlete_city_on(p.user_id, per.ends_on)
    where p.points > 0 and not coalesce(x.hide_from_rankings, false)
  ),
  placed as (
    select a.*, sc.scope,
           case sc.scope when 'city' then a.city_id::text else a.country_code end as place,
           case sc.scope when 'city' then a.city_name else a.country_name end as place_name
    from athletes a cross join (values ('city'), ('country')) sc(scope)
  ),
  fields as (
    select pl.*, count(*) over (partition by pl.scope, pl.place)::int as competitors from placed pl where pl.place is not null
  ),
  measured as (
    select d.key, d.criteria_version, d.criteria, f.*,
           case d.criteria ->> 'measure' when 'active_days' then f.active_days::bigint
                                         when 'improvement' then f.points - f.prev_points
                                         else f.points end as score
    from public.achievement_definitions d
    join fields f on d.criteria -> 'scopes' ? f.scope
    where d.active and d.kind = 'monthly_award' and d.subject = 'athlete' and d.exclusive
      and f.competitors >= coalesce((d.criteria -> 'min_competitors' ->> f.scope)::int, 1)
      and case d.criteria ->> 'measure'
            when 'points' then true
            when 'active_days' then f.active_days >= coalesce((d.criteria ->> 'min_active_days')::int, 1)
            when 'improvement' then f.prev_points >= coalesce((d.criteria ->> 'min_previous_points')::int, 1) and f.points > f.prev_points
            when 'rookie_points' then f.rookie
            else false end
  ),
  ranked as (
    select m.*, rank() over (partition by m.key, m.scope, m.place order by m.score desc, m.points desc, m.last_day) as r
    from measured m
  ),
  winners as (
    select r.*, count(*) over (partition by r.key, r.scope, r.place)::int as sharing from ranked r where r.r = 1
  )
  select w.user_id, w.key, w.criteria_version, w.key || ':' || per.id || ':' || w.scope || ':' || w.place || ':' || w.user_id,
         final_at, per.id, w.scope, w.city_id, w.country_code,
         jsonb_strip_nulls(jsonb_build_object(
           'place', w.place_name, 'points', w.points,
           'active_days', case when w.criteria ->> 'measure' = 'active_days' then w.active_days end,
           'previous_points', case when w.criteria ->> 'measure' = 'improvement' then w.prev_points end,
           'improvement', case when w.criteria ->> 'measure' = 'improvement' then w.score end,
           'competitors', w.competitors, 'co_winners', nullif(w.sharing, 1))),
         jsonb_build_object('finalized', per.id)
  from winners w
  on conflict (award_key) do nothing;
  get diagnostics n = row_count;
  given := given + n;

  -- Perfect Month: everyone who did it.
  insert into public.athlete_achievements (user_id, definition_key, criteria_version, award_key, earned_at, period_id, stats, source)
  select q.user_id, d.key, d.criteria_version, d.key || ':' || per.id || ':' || q.user_id, final_at, per.id,
         jsonb_build_object('weeks', q.weeks, 'workouts_per_week', (d.criteria ->> 'workouts_per_week')::int, 'workouts', q.workouts),
         jsonb_build_object('finalized', per.id)
  from public.achievement_definitions d
  cross join lateral (
    select k.user_id, count(*)::int as weeks, sum(k.n)::int as workouts
    from (
      select s.user_id, wk.monday, count(*)::int as n
      from public.month_weeks(per.starts_on, per.ends_on) wk(monday)
      join public.workout_sessions s on s.local_date between wk.monday and wk.monday + 6
      join public.workout_scores ws on ws.session_id = s.id and ws.status = 'accepted'
      group by s.user_id, wk.monday
      having count(*) >= (d.criteria ->> 'workouts_per_week')::int
    ) k
    group by k.user_id
    having count(*) = (select count(*) from public.month_weeks(per.starts_on, per.ends_on))
  ) q
  where d.key = 'perfect_month' and d.active
  on conflict (award_key) do nothing;
  get diagnostics n = row_count;
  given := given + n;

  -- Exclusive squad awards, per city and per country. Members are counted on the month's last day, like the
  -- boards; a squad closed before then doesn't compete.
  insert into public.squad_achievements (squad_id, definition_key, criteria_version, award_key, earned_at, period_id,
                                         scope, city_id, country_code, stats, source)
  with pts as (
    select l.squad_id, sum(l.points)::bigint as points, max(l.local_date) as last_day
    from public.points_ledger l where l.squad_id is not null and l.month_id = per.id group by l.squad_id
  ),
  squads_in as (
    select p.squad_id, p.points, p.last_day,
           coalesce((select sum(l.points) from public.points_ledger l where l.squad_id = p.squad_id and l.month_id = prev), 0)::bigint as prev_points,
           (select count(*) from public.squad_members m where m.squad_id = p.squad_id and m.joined_at::date <= per.ends_on
              and (m.left_at is null or m.left_at::date > per.ends_on))::int as members,
           c.id as city_id, c.name as city_name, c.country_code, c.country as country_name
    from pts p
    join public.squads s on s.id = p.squad_id
    left join public.cities c on c.id = public.squad_city_on(p.squad_id, per.ends_on)
    where p.points > 0 and (s.archived_at is null or s.archived_at::date > per.ends_on)
  ),
  placed as (
    select a.*, sc.scope,
           case sc.scope when 'city' then a.city_id::text else a.country_code end as place,
           case sc.scope when 'city' then a.city_name else a.country_name end as place_name
    from squads_in a cross join (values ('city'), ('country')) sc(scope)
    where a.members >= 4
  ),
  fields as (
    select pl.*, count(*) over (partition by pl.scope, pl.place)::int as competitors from placed pl where pl.place is not null
  ),
  measured as (
    select d.key, d.criteria_version, d.criteria, f.*,
           case d.criteria ->> 'measure' when 'improvement' then f.points - f.prev_points else f.points end as score
    from public.achievement_definitions d
    join fields f on d.criteria -> 'scopes' ? f.scope
    where d.active and d.kind = 'monthly_award' and d.subject = 'squad' and d.exclusive
      and f.members >= coalesce((d.criteria ->> 'min_members')::int, 4)
      and f.competitors >= coalesce((d.criteria -> 'min_competitors' ->> f.scope)::int, 1)
      and case d.criteria ->> 'measure'
            when 'points' then true
            when 'improvement' then f.prev_points >= coalesce((d.criteria ->> 'min_previous_points')::int, 1) and f.points > f.prev_points
            else false end
  ),
  ranked as (
    select m.*, rank() over (partition by m.key, m.scope, m.place order by m.score desc, m.points desc, m.last_day) as r
    from measured m
  ),
  winners as (
    select r.*, count(*) over (partition by r.key, r.scope, r.place)::int as sharing from ranked r where r.r = 1
  )
  select w.squad_id, w.key, w.criteria_version, w.key || ':' || per.id || ':' || w.scope || ':' || w.place || ':' || w.squad_id,
         final_at, per.id, w.scope, w.city_id, w.country_code,
         jsonb_strip_nulls(jsonb_build_object(
           'place', w.place_name, 'points', w.points, 'members', w.members,
           'previous_points', case when w.criteria ->> 'measure' = 'improvement' then w.prev_points end,
           'improvement', case when w.criteria ->> 'measure' = 'improvement' then w.score end,
           'competitors', w.competitors, 'co_winners', nullif(w.sharing, 1))),
         jsonb_build_object('finalized', per.id)
  from winners w
  on conflict (award_key) do nothing;
  get diagnostics n = row_count;
  given := given + n;

  -- Unbroken Squad: every member on the month's last day hit the weekly bar every week.
  insert into public.squad_achievements (squad_id, definition_key, criteria_version, award_key, earned_at, period_id, stats, source)
  select q.squad_id, d.key, d.criteria_version, d.key || ':' || per.id || ':' || q.squad_id, final_at, per.id,
         jsonb_build_object('members', q.members, 'weeks', (select count(*) from public.month_weeks(per.starts_on, per.ends_on))::int,
                            'workouts_per_week', (d.criteria ->> 'workouts_per_week')::int),
         jsonb_build_object('finalized', per.id)
  from public.achievement_definitions d
  cross join lateral (
    select m.squad_id, count(*)::int as members
    from public.squad_members m
    join public.squads s on s.id = m.squad_id and (s.archived_at is null or s.archived_at::date > per.ends_on)
    where m.joined_at::date <= per.ends_on and (m.left_at is null or m.left_at::date > per.ends_on)
    group by m.squad_id
    having count(*) >= coalesce((d.criteria ->> 'min_members')::int, 4)
       -- nobody in the squad missed the bar in any week
       and bool_and((
         select count(*) from public.month_weeks(per.starts_on, per.ends_on) wk(monday)
         where (select count(*) from public.workout_sessions x join public.workout_scores ws on ws.session_id = x.id
                where x.user_id = m.user_id and ws.status = 'accepted' and x.local_date between wk.monday and wk.monday + 6)
               >= (d.criteria ->> 'workouts_per_week')::int
       ) = (select count(*) from public.month_weeks(per.starts_on, per.ends_on)))
  ) q
  where d.key = 'unbroken_squad' and d.active
  on conflict (award_key) do nothing;
  get diagnostics n = row_count;
  given := given + n;

  update public.competition_periods set finalized_at = now() where id = per.id;

  if announce then
    for note in
      select aa.user_id as who, aa.id, d.name, aa.stats ->> 'place' as place, '' as link
      from public.athlete_achievements aa join public.achievement_definitions d on d.key = aa.definition_key
      where aa.period_id = per.id and d.kind = 'monthly_award' and aa.revoked_at is null and aa.created_at = now()
      union all
      select m.user_id, sa.id, d.name || ' · ' || s.name, sa.stats ->> 'place', '?kind=squad'
      from public.squad_achievements sa join public.achievement_definitions d on d.key = sa.definition_key
      join public.squads s on s.id = sa.squad_id
      join public.squad_members m on m.squad_id = sa.squad_id and m.left_at is null
      where sa.period_id = per.id and d.kind = 'monthly_award' and sa.revoked_at is null and sa.created_at = now()
    loop
      perform public.enqueue_notification(note.who, 'awards', note.name,
        public.period_name(per.id) || coalesce(' · ' || note.place, '') || '. It''s in your trophy cabinet.',
        '/achievement/' || note.id || note.link,
        'award:' || note.id || ':' || note.who);
    end loop;
  end if;
  return given;
end;
$$;

-- The championships of a closed season, from its frozen standings (was the second half of finalize_season).
create function public.issue_championships(target text, announce boolean)
returns int
language plpgsql
set search_path = ''
as $$
declare
  per public.competition_periods;
  final_at timestamptz := public.period_final_at(target);
  given int := 0;
  n int;
  note record;
begin
  select * into per from public.competition_periods p where p.id = target;

  -- Championships, from the frozen standings.
  insert into public.athlete_achievements (user_id, definition_key, criteria_version, award_key, earned_at, period_id,
                                           scope, city_id, country_code, stats, source)
  with eligible as (
    select ss.*, c.name as city_name, c.country as country_name,
           rank() over (partition by ss.scope, ss.place order by ss.points desc, ss.last_day) as place_rank
    from public.season_standings ss
    left join public.cities c on c.id = ss.city_id
    where ss.period_id = per.id and ss.board = 'athletes' and ss.user_id is not null
      and not exists (select 1 from public.workout_sessions s join public.workout_scores ws on ws.session_id = s.id
                      where s.user_id = ss.user_id and ws.status = 'needs_review'
                        and s.local_date between per.starts_on and per.ends_on)
  ),
  placed as (select e.*, count(*) over (partition by e.scope, e.place, e.place_rank)::int as sharing from eligible e)
  select e.user_id, d.key, d.criteria_version, d.key || ':' || per.id || ':' || e.place || ':' || e.user_id,
         final_at, per.id, e.scope, e.city_id, e.country_code,
         jsonb_strip_nulls(jsonb_build_object(
           'place', case e.scope when 'city' then e.city_name else e.country_name end,
           'points', e.points, 'competitors', e.total_ranked, 'co_winners', nullif(e.sharing, 1))),
         jsonb_build_object('finalized', per.id)
  from placed e
  join public.achievement_definitions d
    on d.active and d.kind = 'championship' and d.subject = 'athlete'
   and d.criteria ->> 'scope' = e.scope and (d.criteria ->> 'place_rank')::int = e.place_rank
   and e.total_ranked >= coalesce((d.criteria ->> 'min_competitors')::int, 1)
  on conflict (award_key) do nothing;
  get diagnostics n = row_count;
  given := given + n;

  insert into public.squad_achievements (squad_id, definition_key, criteria_version, award_key, earned_at, period_id,
                                         scope, city_id, country_code, stats, source)
  with eligible as (
    select ss.*, c.name as city_name, c.country as country_name,
           rank() over (partition by ss.scope, ss.place order by ss.points desc, ss.last_day) as place_rank
    from public.season_standings ss
    left join public.cities c on c.id = ss.city_id
    where ss.period_id = per.id and ss.board = 'squads' and ss.squad_id is not null
      and not exists (select 1 from public.workout_sessions s join public.workout_scores ws on ws.session_id = s.id
                      where s.squad_id = ss.squad_id and ws.status = 'needs_review'
                        and s.local_date between per.starts_on and per.ends_on)
  ),
  placed as (select e.*, count(*) over (partition by e.scope, e.place, e.place_rank)::int as sharing from eligible e)
  select e.squad_id, d.key, d.criteria_version, d.key || ':' || per.id || ':' || e.place || ':' || e.squad_id,
         final_at, per.id, e.scope, e.city_id, e.country_code,
         jsonb_strip_nulls(jsonb_build_object(
           'place', case e.scope when 'city' then e.city_name else e.country_name end,
           'points', e.points, 'members', e.members, 'competitors', e.total_ranked, 'co_winners', nullif(e.sharing, 1))),
         jsonb_build_object('finalized', per.id)
  from placed e
  join public.achievement_definitions d
    on d.active and d.kind = 'championship' and d.subject = 'squad'
   and d.criteria ->> 'scope' = e.scope and (d.criteria ->> 'place_rank')::int = e.place_rank
   and e.total_ranked >= coalesce((d.criteria ->> 'min_competitors')::int, 1)
  on conflict (award_key) do nothing;
  get diagnostics n = row_count;
  given := given + n;

  if announce then
    for note in
      select aa.user_id as who, aa.id, d.name, aa.stats ->> 'place' as place, '' as link
      from public.athlete_achievements aa join public.achievement_definitions d on d.key = aa.definition_key
      where aa.period_id = per.id and d.kind = 'championship' and aa.created_at = now()
      union all
      select sm.user_id, sa.id, d.name || ' · ' || s.name, sa.stats ->> 'place', '?kind=squad'
      from public.squad_achievements sa join public.achievement_definitions d on d.key = sa.definition_key
      join public.squads s on s.id = sa.squad_id
      join public.squad_members sm on sm.squad_id = sa.squad_id and sm.left_at is null
      where sa.period_id = per.id and d.kind = 'championship' and sa.created_at = now()
    loop
      perform public.enqueue_notification(note.who, 'awards', note.name,
        public.period_name(per.id) || coalesce(' · ' || note.place, '') || '. It''s in your trophy cabinet.',
        '/achievement/' || note.id || note.link, 'award:' || note.id || ':' || note.who);
    end loop;
  end if;
  return given;
end;
$$;

-- Same as 20261219050000_season_archive.sql, plus: it waits for paused days, and gives championships only with titles on.
create or replace function public.finalize_season(target text, announce boolean default true)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  per public.competition_periods;
  m text;
  given int := 0;
begin
  perform public.ensure_competition_periods();
  select * into per from public.competition_periods p where p.id = target and p.kind = 'season' for update;
  if per.id is null then
    raise exception 'invalid_period' using errcode = 'P0001';
  end if;
  if per.finalized_at is not null then
    return 0;
  end if;
  if now() < public.period_final_at(per.id) then
    raise exception 'period_not_over' using errcode = 'P0001';
  end if;

  if public.has_waiting_days(per.starts_on, per.ends_on) then
    raise exception 'days_are_waiting' using errcode = 'P0001';
  end if;

  -- Its months first (they became final earlier).
  for m in
    select p.id from public.competition_periods p
    where p.kind = 'month' and p.finalized_at is null and p.starts_on between per.starts_on and per.ends_on
    order by p.starts_on
  loop
    perform public.finalize_month(m, announce);
  end loop;

  -- Athletes: ranked = points this season and not hidden from rankings; city on the season's last day.
  insert into public.season_standings (period_id, board, scope, place, city_id, country_code, user_id, rank, points, last_day, total_ranked)
  with totals as (
    select l.user_id, sum(l.points)::bigint as points, max(l.local_date) as last_day
    from public.points_ledger l where l.user_id is not null and l.season_id = per.id group by l.user_id
  ),
  placed as (
    select t.*, c.id as city_id, c.country_code
    from totals t
    join public.profiles pr on pr.id = t.user_id
    left join public.profile_private x on x.user_id = t.user_id
    join public.cities c on c.id = public.athlete_city_on(t.user_id, per.ends_on)
    where t.points > 0 and not coalesce(x.hide_from_rankings, false)
  )
  select per.id, 'athletes', sc.scope, case sc.scope when 'city' then a.city_id::text else a.country_code end,
         a.city_id, a.country_code, a.user_id,
         rank() over (partition by sc.scope, case sc.scope when 'city' then a.city_id::text else a.country_code end order by a.points desc),
         a.points, a.last_day,
         count(*) over (partition by sc.scope, case sc.scope when 'city' then a.city_id::text else a.country_code end)
  from placed a cross join (values ('city'), ('country')) sc(scope);

  -- Squads: ranked = points this season and 4 or more members on its last day, not closed before then.
  insert into public.season_standings (period_id, board, scope, place, city_id, country_code, squad_id, rank, points, last_day, members, total_ranked)
  with totals as (
    select l.squad_id, sum(l.points)::bigint as points, max(l.local_date) as last_day
    from public.points_ledger l where l.squad_id is not null and l.season_id = per.id group by l.squad_id
  ),
  placed as (
    select t.*, c.id as city_id, c.country_code,
           (select count(*) from public.squad_members sm where sm.squad_id = t.squad_id and sm.joined_at::date <= per.ends_on
              and (sm.left_at is null or sm.left_at::date > per.ends_on))::int as members
    from totals t
    join public.squads s on s.id = t.squad_id
    join public.cities c on c.id = public.squad_city_on(t.squad_id, per.ends_on)
    where t.points > 0 and (s.archived_at is null or s.archived_at::date > per.ends_on)
  )
  select per.id, 'squads', sc.scope, case sc.scope when 'city' then a.city_id::text else a.country_code end,
         a.city_id, a.country_code, a.squad_id,
         rank() over (partition by sc.scope, case sc.scope when 'city' then a.city_id::text else a.country_code end order by a.points desc),
         a.points, a.last_day, a.members,
         count(*) over (partition by sc.scope, case sc.scope when 'city' then a.city_id::text else a.country_code end)
  from placed a cross join (values ('city'), ('country')) sc(scope)
  where a.members >= 4;

  update public.competition_periods set finalized_at = now() where id = per.id;
  if per.titles then
    given := public.issue_championships(per.id, announce);
  end if;
  return given;
end;
$$;

create or replace function public.finalize_due_periods()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  p record;
  closed int := 0;
begin
  perform public.ensure_competition_periods();
  for p in
    select cp.id, cp.kind, public.period_final_at(cp.id) as final_at from public.competition_periods cp
    where cp.finalized_at is null and public.period_final_at(cp.id) <= now()
    order by public.period_final_at(cp.id), cp.kind
  loop
    -- Skip a month its season already closed in this run.
    continue when (select cp.finalized_at from public.competition_periods cp where cp.id = p.id) is not null;
    -- Nor one with days that still wait for their points: it closes once they are released.
    continue when (select public.has_waiting_days(cp.starts_on, cp.ends_on) from public.competition_periods cp where cp.id = p.id);
    -- Winners of a period that closed long ago (the first run on a database with old data) aren't notified.
    if p.kind = 'month' then
      perform public.finalize_month(p.id, now() < p.final_at + interval '7 days');
    else
      perform public.finalize_season(p.id, now() < p.final_at + interval '7 days');
    end if;
    closed := closed + 1;
  end loop;
  return closed;
end;
$$;

-- Hold a period's titles back before it closes, or give a closed season's afterwards. Monthly awards have no frozen results
-- to give them from later, so for a month holding back is final.
create function public.set_period_titles(target text, give boolean, reason text, changed_by text)
returns int
language plpgsql
set search_path = ''
as $$
declare
  per public.competition_periods;
begin
  if give is null or char_length(btrim(coalesce(reason, ''))) = 0 or char_length(btrim(coalesce(changed_by, ''))) = 0 then
    raise exception 'reason_required' using errcode = 'P0001';
  end if;
  select * into per from public.competition_periods p where p.id = target for update;
  if per.id is null then
    raise exception 'invalid_period' using errcode = 'P0001';
  end if;
  if give then
    if not per.ranked then
      raise exception 'period_is_practice' using errcode = 'P0001';
    end if;
    if per.kind <> 'season' or per.finalized_at is null then
      raise exception 'only_closed_seasons' using errcode = 'P0001';
    end if;
  elsif per.titles and per.finalized_at is not null then
    raise exception 'titles_already_given' using errcode = 'P0001';
  end if;
  if per.titles = give then
    return 0;
  end if;
  update public.competition_periods set titles = give where id = per.id;
  insert into public.competition_settings_log (name, old_value, new_value, reason, changed_by)
  values ('titles ' || per.id, per.titles::text, give::text, btrim(set_period_titles.reason), btrim(set_period_titles.changed_by));
  return case when give then public.issue_championships(per.id, true) else 0 end;
end;
$$;

-- 4. What the app sees ----------------------------------------------------------------------------------------------------------------------
-- Same as 20261217020000_four_seasons.sql, plus ranked, titles and points_paused. (New columns need a new function.)
drop function public.competition_now(date);
create function public.competition_now(on_date date default NULL::date)
returns table (id text, kind text, name text, season_type text, year integer, starts_on date, ends_on date, today date, days_left integer, progress numeric, status text, final_at timestamp with time zone,
               ranked boolean, titles boolean, points_paused boolean)
language sql
stable
security definer
set search_path = ''
as $$
  with me as (
    select (now() at time zone coalesce(
      (select pp.home_timezone from public.profile_private pp where pp.user_id = public.require_user_uid()),
      'UTC'))::date as today
  ),
  wanted as (
    select public.season_id_of(coalesce(on_date, me.today)) as id, me.today from me
    union all
    select public.month_id_of(coalesce(on_date, me.today)), me.today from me
  )
  select w.id, b.kind, public.period_name(w.id),
         case b.kind when 'season' then public.season_type_of(b.starts_on) end,
         case b.kind when 'season' then public.season_year_of(b.starts_on) else extract(year from b.starts_on)::int end,
         b.starts_on, b.ends_on, w.today,
         least(greatest(b.ends_on - w.today, 0), b.ends_on - b.starts_on),
         round(least(greatest((w.today - b.starts_on + 1)::numeric / (b.ends_on - b.starts_on + 1), 0), 1), 3),
         case when p.finalized_at is not null then 'final'
              when w.today > b.ends_on then 'closing'
              when w.today < b.starts_on then 'upcoming'
              else 'active' end,
         public.period_final_at(w.id), coalesce(p.ranked, false), coalesce(p.titles, false),
         (select cs.points_paused from public.competition_settings cs)
  from wanted w
  cross join lateral public.period_bounds(w.id) b
  left join public.competition_periods p on p.id = w.id
  order by b.kind desc;  -- season first, then month
$$;

revoke all on function public.competition_now(date) from public, anon;
grant execute on function public.competition_now(date) to authenticated;

revoke all on function
  public.competition_settings_log_guard(),
  public.set_competition_switch(text, text, text, text),
  public.has_waiting_days(date, date),
  public.release_waiting_days(boolean, text, text, int),
  public.issue_championships(text, boolean),
  public.set_period_titles(text, boolean, text, text)
from public, anon, authenticated;
