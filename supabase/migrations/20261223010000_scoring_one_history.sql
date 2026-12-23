-- A workout is paid under one rule version, once (release blocker found by the scoring audit, 2026-12-22).
--
-- The defect: the scorer chose the rule version by comparing start times on every run, and then only counted what
-- had been paid under *that* version. A second version dated before an existing workout therefore paid it again on
-- the next rescore. The ledger's unique rule included the version, so the database allowed it.
--
-- What changes:
--   1. The ledger holds one numbered history per workout or challenge award, whatever the version (unique index).
--   2. A workout keeps the version that judged it, and an athlete's day is judged by one version.
--   3. A version that has judged workouts can't be edited or moved, no version can start before workouts that
--      already exist, and switching one off can't hand scoring back to an older one.
--   4. A closed season is closed: the scorer leaves it alone and takes turns with the job that closes it.
--   5. Ledger rows can't be edited or deleted, by anyone. Corrections after a season closed are new rows, made by two
--      named people with a reason (points_corrections).
--
-- Safe on existing data: writes no points and changes no row. If the ledger already holds two awards for one source
-- it stops, so that a person can look first (docs/scoring-v2/production-checks.md, query 5).
--
-- destructive-ok: no table data is deleted by this migration. The two deletes are inside health_records_removed(), unchanged
-- since 20261201050000: they drop a live workout's Apple Health evidence when the athlete deletes that record.

do $$
begin
  if exists (select 1 from public.points_ledger group by source_type, source_id, revision having count(*) > 1) then
    raise exception 'The ledger already holds more than one award for the same source. Nothing was changed. Look at those rows first.';
  end if;
end;
$$;

-- 1. The guarantee ---------------------------------------------------------------------------------------------------
create unique index points_ledger_one_history on public.points_ledger (source_type, source_id, revision);

-- 2. Which version judges a workout -------------------------------------------------------------------------------------
create unique index scoring_rule_versions_one_start on public.scoring_rule_versions (active_from);

create function public.scoring_version_for(workout uuid)
returns text
language sql
stable
set search_path = ''
as $$
  select coalesce(
    -- Judged or paid before: always the same version.
    (select ws.rule_version from public.workout_scores ws where ws.session_id = s.id),
    (select l.rule_version from public.points_ledger l
      where l.source_type = 'workout' and l.source_id = s.id and l.revision = 0),
    -- Otherwise the version of its day: the one that judged the day's other workouts, or was in force when the day
    -- began. That makes a day come out the same in whatever order its workouts arrive. Nothing was in force when the
    -- workout started: no version, no points.
    (select coalesce(
       -- (Looked up one by one from the athlete's own day: as a join, Postgres may read every score there is.)
       (select d.version from (
          select (select ws.rule_version from public.workout_scores ws where ws.session_id = o.id) as version, o.started_at, o.id
          from public.workout_sessions o where o.user_id = s.user_id and o.local_date = s.local_date) d
         where d.version is not null order by d.started_at, d.id limit 1),
       (select d.version from public.scoring_rule_versions d
         where d.active_from <= s.local_date::timestamp at time zone s.home_timezone
         order by d.active_from desc limit 1),
       v.version)
     from public.scoring_rule_versions v
     where v.active_from <= s.started_at order by v.active_from desc limit 1))
  from public.workout_sessions s where s.id = workout
$$;

create function public.season_is_closed(on_date date)
returns boolean
language sql
stable
set search_path = ''
as $$
  select exists (select 1 from public.competition_periods p where p.id = public.season_id_of(on_date) and p.finalized_at is not null)
$$;

-- Same as 20261112040000_workout_review.sql except for the three places named above: off means off, the version comes
-- from scoring_version_for(), and what was already paid counts under any version.
create or replace function public.score_workouts_of_day(target_user uuid, target_date date)
returns void
language plpgsql
set search_path = ''
as $$
declare
  rule public.scoring_rule_versions;
  cfg jsonb;
  s public.workout_sessions;
  f jsonb;
  groups jsonb := '[]'::jsonb;
  g jsonb;
  last jsonb;
  last_idx int;
  mergeable boolean;
  member jsonb;
  anchor public.workout_sessions;
  active_s numeric;
  min_minutes numeric;
  cats text[];
  n_cats int;
  eff numeric;
  inten numeric;
  base_pts int;
  verif_pts int;
  perf_pts int;
  factor numeric;
  total int;
  status text;
  why text;
  rank int := 0;
  already int;
  revisions int;
  i int;
  review record;
  rejected_why text;
begin
  if public.challenge_active_rule() is null then
    return; -- scoring is switched off: nothing is scored or re-scored
  end if;
  perform pg_advisory_xact_lock(hashtextextended('score:' || target_user::text, 0));

  -- 1. Collect the day's finished workouts in start order and merge back-to-back ones.
  for s in
    select w.* from public.workout_sessions w
    where w.user_id = target_user and w.local_date = target_date and w.state in ('submitted', 'accepted', 'needs_review')
    order by w.started_at, w.id
  loop
    select * into rule from public.scoring_rule_versions v where v.version = public.scoring_version_for(s.id);
    continue when rule.version is null; -- scoring was not switched on when this workout started
    f := public.workout_scoring_facts(s.id, rule.config) || jsonb_build_object('rule', rule.version);

    -- A person's latest decision on this workout overrides the automatic checks.
    select r.decision, r.reason into review from public.workout_reviews r where r.session_id = s.id order by r.id desc limit 1;
    if review.decision = 'rejected' then
      f := f || jsonb_build_object('rejected', review.reason);
    elsif review.decision = 'accepted' then
      f := (f - 'issue') || jsonb_build_object('notes', (f -> 'notes') || '["Reviewed and accepted by Squad Six."]'::jsonb);
    end if;

    -- Only a workout that could score on its own (has evidence, no plausibility problem) is merged, and
    -- only into the last such workout of the day. So an empty session can neither wipe out a real
    -- workout's points nor be slipped between two halves to stop them merging.
    mergeable := jsonb_array_length(f -> 'categories') > 0 and f ->> 'issue' is null and not f ? 'rejected';
    last := case when last_idx is not null then groups -> last_idx end;
    if mergeable and last is not null
       and last ->> 'activity' = s.activity and last ->> 'rule' = rule.version
       and s.started_at - (last ->> 'ended_at')::timestamptz < make_interval(mins => (rule.config ->> 'merge_gap_min')::int) then
      groups := jsonb_set(groups, array[last_idx::text], last || jsonb_build_object(
        'ended_at', greatest(s.ended_at, (last ->> 'ended_at')::timestamptz), 'members', (last -> 'members') || jsonb_build_array(f)));
    else
      groups := groups || jsonb_build_array(jsonb_build_object(
        'activity', s.activity, 'rule', rule.version, 'ended_at', s.ended_at, 'members', jsonb_build_array(f)));
      if mergeable then
        last_idx := jsonb_array_length(groups) - 1;
      end if;
    end if;
  end loop;

  -- 2. Score each group and write the outcome.
  for g in select * from jsonb_array_elements(groups) loop
    select * into rule from public.scoring_rule_versions where version = g ->> 'rule';
    cfg := rule.config;
    select * into anchor from public.workout_sessions where id = (g -> 'members' -> 0 ->> 'session_id')::uuid;

    select sum((m ->> 'active_seconds')::numeric) into active_s from jsonb_array_elements(g -> 'members') m;
    -- A category counts for a merged workout only if every part has it.
    select array_agg(c order by c) into cats
      from jsonb_array_elements_text(g -> 'members' -> 0 -> 'categories') c
      where not exists (select 1 from jsonb_array_elements(g -> 'members') m where not (m -> 'categories') ? c);
    cats := coalesce(cats, '{}');
    n_cats := cardinality(cats);
    min_minutes := coalesce((cfg -> 'min_active_min' ->> anchor.activity)::numeric, (cfg -> 'min_active_min' ->> 'default')::numeric);

    base_pts := 0; verif_pts := 0; perf_pts := 0; factor := 0; total := 0; why := null; eff := null; inten := null;
    select m ->> 'issue' into why from jsonb_array_elements(g -> 'members') m where m ->> 'issue' is not null limit 1;

    select m ->> 'rejected' into rejected_why from jsonb_array_elements(g -> 'members') m where m ? 'rejected' limit 1;

    if rejected_why is not null then
      status := 'rejected';
      why := 'Reviewed by Squad Six and not counted: ' || rejected_why;
    elsif why is not null then
      status := 'needs_review';
      why := why || ' It earns no points until a person at Squad Six has reviewed it.';
    elsif active_s < min_minutes * 60 then
      status := 'recorded';
      why := format('Active time was under the %s-minute minimum.', min_minutes);
    elsif n_cats = 0 then
      status := 'recorded';
      why := 'No evidence besides the timer, so this workout is saved but earns no points.';
    else
      rank := rank + 1;
      factor := coalesce((cfg -> 'daily' ->> (rank - 1))::numeric, 0);
      base_pts := (cfg ->> 'base')::int;
      verif_pts := (cfg -> 'verification' ->> least(n_cats, jsonb_array_length(cfg -> 'verification') - 1))::int;
      select p.effort, p.intensity into eff, inten from public.scoring_performance(
        cfg, anchor.activity, active_s,
        -- Distance counts only if every part of the workout has a validated distance.
        case when exists (select 1 from jsonb_array_elements(g -> 'members') m where m ->> 'distance_m' is null) then null
             else (select sum((m ->> 'distance_m')::numeric) from jsonb_array_elements(g -> 'members') m) end,
        (select sum((m ->> 'live_sets')::int) from jsonb_array_elements(g -> 'members') m)::int) p;
      perf_pts := round(eff + inten);
      total := round((base_pts + verif_pts + perf_pts) * factor);
      if factor = 0 then
        status := 'recorded';
        why := 'Third or later workout of the day: saved, but only the first two earn points.';
      else
        status := 'accepted';
      end if;
    end if;

    i := 0;
    for member in select * from jsonb_array_elements(g -> 'members') loop
      insert into public.workout_scores as ws
        (session_id, rule_version, status, merged_into, categories, base, verification, performance, factor, total, detail)
      values (
        (member ->> 'session_id')::uuid, rule.version,
        case when i = 0 then status else 'merged' end,
        case when i = 0 then null else anchor.id end,
        case when i = 0 then cats else '{}' end,
        case when i = 0 then base_pts else 0 end,
        case when i = 0 then verif_pts else 0 end,
        case when i = 0 then perf_pts else 0 end,
        case when i = 0 then factor else 0 end,
        case when i = 0 then total else 0 end,
        case when i = 0 then jsonb_strip_nulls(jsonb_build_object(
          'active_minutes', round(active_s / 60, 1),
          'merged_workouts', jsonb_array_length(g -> 'members'),
          'effort', round(eff, 2), 'intensity', round(inten, 2),
          'distance_m', (select sum((m ->> 'distance_m')::numeric) from jsonb_array_elements(g -> 'members') m),
          'distance_source', g -> 'members' -> 0 ->> 'distance_source',
          'live_sets', (select sum((m ->> 'live_sets')::int) from jsonb_array_elements(g -> 'members') m),
          'reason', why,
          'notes', member -> 'notes'))
        else jsonb_build_object('reason', 'Counted together with the workout just before it (same activity, less than 2 hours apart).',
                                'notes', member -> 'notes') end)
      on conflict (session_id) do update set
        rule_version = excluded.rule_version, status = excluded.status, merged_into = excluded.merged_into,
        categories = excluded.categories, base = excluded.base, verification = excluded.verification,
        performance = excluded.performance, factor = excluded.factor, total = excluded.total, detail = excluded.detail,
        scored_at = case when (ws.status, ws.total, ws.categories) is distinct from (excluded.status, excluded.total, excluded.categories)
                         then now() else ws.scored_at end;

      -- Ledger: bring this workout's awarded points in line with what it should have now. Everything already
      -- paid counts, whatever version paid it.
      select s2.* into s from public.workout_sessions s2 where s2.id = (member ->> 'session_id')::uuid;
      select coalesce(sum(points), 0), count(*) filter (where kind = 'adjustment') into already, revisions
        from public.points_ledger where source_type = 'workout' and source_id = s.id;
      if (case when i = 0 then total else 0 end) <> already then
        insert into public.points_ledger (user_id, squad_id, season, local_date, source_type, source_id, rule_version, kind, revision, points, reason)
        values (
          s.user_id, s.squad_id, extract(year from s.local_date)::int, s.local_date, 'workout', s.id, rule.version,
          case when already = 0 and revisions = 0 and i = 0 then 'award' else 'adjustment' end,
          case when already = 0 and revisions = 0 and i = 0 then 0 else revisions + 1 end,
          (case when i = 0 then total else 0 end) - already,
          case when already = 0 and revisions = 0 and i = 0 then 'Workout scored'
               else 'Re-scored: evidence or the day''s other workouts changed' end);
      end if;
      i := i + 1;
    end loop;
  end loop;
end;
$$;

-- 4. A closed season is closed. The shared row lock makes scoring and finalize_season() take turns.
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
  if closed_at is not null then
    return;
  end if;
  perform public.score_workouts_of_day(target_user, target_date);
  perform public.challenge_evaluate(target_user, target_date);
end;
$$;

-- A review in a closed season would change nothing, so it says so.
create or replace function public.review_workout(target uuid, decision text, reason text, reviewer text)
returns workout_scores
language plpgsql
set search_path = ''
as $$
declare
  s public.workout_sessions;
  result public.workout_scores;
begin
  select * into s from public.workout_sessions where id = target;
  if s.id is null or not exists (select 1 from public.workout_scores ws where ws.session_id = target) then
    raise exception 'workout_not_scored' using errcode = 'P0001';
  end if;
  if public.season_is_closed(s.local_date) then
    raise exception 'season_closed' using errcode = 'P0001'; -- see correct_workout_points()
  end if;
  insert into public.workout_reviews (session_id, decision, reason, reviewer)
  values (target, review_workout.decision, btrim(review_workout.reason), btrim(review_workout.reviewer));
  perform public.score_day(s.user_id, s.local_date);
  select * into result from public.workout_scores where session_id = target;
  return result;
end;
$$;

-- Withdrawing a record: one row back to zero (it wrote one per rule version, which the new unique index refuses).
create or replace function public.health_records_removed(record_ids text[])
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := public.require_user_uid();
  r record;
  n int := 0;
begin
  for r in
    select x.id as evidence_id, w.id, w.origin, w.user_id, w.local_date
    from public.workout_evidence x join public.workout_sessions w on w.id = x.session_id
    where x.provider = 'healthkit' and x.external_record_id = any (record_ids[1:200])
      and w.user_id = uid and w.ended_at > now() - interval '7 days'
  loop
    if r.origin = 'imported' then
      update public.workout_sessions set state = 'abandoned' where id = r.id;
      -- The day's rescore only settles finished workouts, so take back here everything this one was paid, in one
      -- adjustment (the ledger is never edited, only corrected).
      perform pg_advisory_xact_lock(hashtextextended('score:' || r.user_id::text, 0));
      if not public.season_is_closed(r.local_date) then
        insert into public.points_ledger (user_id, squad_id, season, local_date, source_type, source_id, rule_version, kind, revision, points, reason)
        select first.user_id, first.squad_id, first.season, first.local_date, 'workout', r.id, first.rule_version, 'adjustment',
               paid.last_revision + 1, -paid.points, 'Withdrawn: removed from Apple Health'
        from (select sum(l.points)::int as points, max(l.revision) as last_revision from public.points_ledger l
              where l.source_type = 'workout' and l.source_id = r.id) paid
        join public.points_ledger first on first.source_type = 'workout' and first.source_id = r.id and first.revision = 0
        where paid.points <> 0;
      end if;
      update public.workout_scores
        set status = 'rejected', total = 0, scored_at = now(),
            detail = coalesce(detail, '{}'::jsonb) || jsonb_build_object('reason', 'Removed from Apple Health, so it no longer counts.')
        where session_id = r.id;
    else
      delete from public.workout_metrics where session_id = r.id and source = 'healthkit';
      delete from public.workout_evidence where id = r.evidence_id;
    end if;
    perform public.score_day(r.user_id, r.local_date);
    n := n + 1;
  end loop;
  return n;
end;
$$;

-- 3. Rule versions -----------------------------------------------------------------------------------------------------------
create function public.scoring_rule_versions_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  in_use boolean := tg_op = 'UPDATE' and (
    exists (select 1 from public.workout_scores ws where ws.rule_version = new.version)
    or exists (select 1 from public.points_ledger l where l.rule_version = new.version));
begin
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
create trigger scoring_rule_versions_guard before insert or update on public.scoring_rule_versions
  for each row execute function public.scoring_rule_versions_guard();

-- 5. The ledger is append-only ----------------------------------------------------------------------------------------------------
create function public.points_ledger_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  -- Generated columns aren't filled in yet in a BEFORE trigger, and deleting an account or squad blanks its link.
  free text[] := '{user_id,squad_id,month_id,season_id}';
begin
  if tg_op = 'UPDATE' and to_jsonb(new) - free = to_jsonb(old) - free
     and (new.user_id is null or new.user_id = old.user_id)
     and (new.squad_id is null or new.squad_id = old.squad_id) then
    return new;
  end if;
  raise exception 'ledger_is_append_only' using errcode = 'P0001';
end;
$$;
create trigger points_ledger_guard before update or delete on public.points_ledger
  for each row execute function public.points_ledger_guard();

create table public.points_corrections (
  id bigint generated always as identity primary key,
  ledger_id bigint not null unique references public.points_ledger (id),
  before_points int not null,
  after_points int not null,
  reason text not null check (char_length(btrim(reason)) >= 10),
  requested_by text not null check (char_length(btrim(requested_by)) > 0),
  approved_by text not null check (char_length(btrim(approved_by)) > 0),
  created_at timestamptz not null default now()
);
comment on table public.points_corrections is
  'Points changed by people after a season closed: who asked, who approved and why. Operators only.';
alter table public.points_corrections enable row level security;
revoke all on public.points_corrections from anon, authenticated;

-- Operators only, from the SQL editor. While a season is open, review_workout() is the way: a correction there would be
-- undone by the next rescore. Season results that are already frozen don't change; publish the correction instead.
create function public.correct_workout_points(target uuid, new_total int, reason text, requested_by text, approved_by text)
returns void
language plpgsql
set search_path = ''
as $$
declare
  first public.points_ledger;
  paid int;
  last_revision int;
  row_id bigint;
begin
  if lower(btrim(requested_by)) = lower(btrim(approved_by)) then
    raise exception 'two_people_required' using errcode = 'P0001';
  end if;
  select * into first from public.points_ledger l
    where l.source_type = 'workout' and l.source_id = target and l.revision = 0;
  if first.id is null then
    raise exception 'nothing_to_correct' using errcode = 'P0001';
  end if;
  if not public.season_is_closed(first.local_date) then
    raise exception 'season_is_open' using errcode = 'P0001';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('score:' || coalesce(first.user_id, target)::text, 0));
  select sum(l.points)::int, max(l.revision) into paid, last_revision
    from public.points_ledger l where l.source_type = 'workout' and l.source_id = target;
  if new_total is null or new_total < 0 or new_total = paid then
    raise exception 'invalid_correction' using errcode = 'P0001';
  end if;
  insert into public.points_ledger (user_id, squad_id, season, local_date, source_type, source_id, rule_version, kind, revision, points, reason)
  values (first.user_id, first.squad_id, first.season, first.local_date, 'workout', target, first.rule_version, 'adjustment',
          last_revision + 1, new_total - paid, 'Correction: ' || btrim(correct_workout_points.reason))
  returning id into row_id;
  insert into public.points_corrections (ledger_id, before_points, after_points, reason, requested_by, approved_by)
  values (row_id, paid, new_total, btrim(correct_workout_points.reason), btrim(correct_workout_points.requested_by),
          btrim(correct_workout_points.approved_by));
end;
$$;

revoke all on function
  public.scoring_version_for(uuid),
  public.season_is_closed(date),
  public.scoring_rule_versions_guard(),
  public.points_ledger_guard(),
  public.correct_workout_points(uuid, int, text, text, text)
from public, anon, authenticated;
