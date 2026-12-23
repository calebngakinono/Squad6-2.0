#!/usr/bin/env bash
# Scores the same workouts from many real connections at once and checks that nobody is paid twice. pgTAP runs in one
# connection, so it can't show this.
#
# It COMMITS test data, so it only runs on a local, disposable database without any accounts (CI, or a throwaway).
#
# Usage: scripts/scoring-concurrency.sh <database url>
#        ROUNDS=40 scripts/scoring-concurrency.sh ...   (days scored per scenario, default 20)
set -euo pipefail

db="${1:?usage: scoring-concurrency.sh <database url>}"
case "$db" in
  *@127.0.0.1[:/]*|*@localhost[:/]*|*host=/*) ;;
  *) echo "Refusing: only a local database."; exit 1 ;;
esac
rounds="${ROUNDS:-20}"
export PGOPTIONS="-c timezone=UTC"
q() { psql "$db" -qXAt -v ON_ERROR_STOP=1 "$@"; }
[ "$(q -c 'select (select count(*) from auth.users) + (select count(*) from public.points_ledger)')" = 0 ] ||
  { echo "Refusing: this database has accounts or points in it. Use a disposable one."; exit 1; }

u=00000000-0000-4000-8000-0000000000c1
errors=$(mktemp); trap 'rm -f "$errors"' EXIT
q >/dev/null <<SQL
update public.competition_periods set finalized_at = null;
insert into auth.users (id, email) values ('$u', 'concurrency@example.com');
insert into public.scoring_rule_versions (version, config)
  select 'v2', jsonb_set(config, '{base}', '100') from public.scoring_rule_versions where version = 'v1';
-- An hour of yoga with heart rate on each day (225 points under v1), saved while scoring is off.
insert into public.workout_sessions (id, user_id, client_session_id, activity, state, started_at, ended_at, active_seconds, home_timezone, local_date, origin)
  select ('00000000-0000-4000-8000-0000000c1' || lpad(n::text, 3, '0'))::uuid, '$u', gen_random_uuid(), 'yoga', 'submitted',
         t, t + interval '1 hour', 3600, 'UTC', t::date, 'imported'
  from generate_series(1, $rounds) n, lateral (select timestamptz '2026-06-01 10:00+00' + n * interval '1 day' as t) x;
insert into public.workout_evidence (session_id, provider, external_record_id, source_bundle_id, started_at, ended_at, overlap, hr_samples, hr_minutes, hr_min, hr_avg, hr_max)
  select id, 'healthkit', 'HK-' || id, 'com.example', started_at, ended_at, 1, 500, 58, 80, 110, 140 from public.workout_sessions;
insert into public.workout_metrics (session_id, metric, value, source, provenance)
  select id, m, v, 'healthkit', 'synced' from public.workout_sessions, (values ('platform_overlap', 1), ('hr_coverage', 0.97)) x (m, v);
alter table public.scoring_rule_versions disable trigger user;
update public.scoring_rule_versions set active_from = '2026-05-01' where version = 'v1';
SQL

failed=0
check() { # <what> <expected> <got>
  if [ "$2" = "$3" ]; then echo "ok - $1 ($3)"; else echo "not ok - $1: expected $2, got $3"; failed=1; fi
}
score() { q -c "select public.score_day('$u', date '2026-06-01' + $1)" >/dev/null 2>>"$errors" & }
paid() { q -c "select count(*) || ' workouts, ' || count(*) filter (where points <> 225 or awards <> 1) || ' wrong'
  from (select sum(points) as points, count(*) filter (where kind = 'award') as awards from public.points_ledger group by source_type, source_id) x"; }

for n in $(seq 1 "$rounds"); do for _ in 1 2 3 4 5 6 7 8; do score "$n"; done; wait; done
check "8 connections score the same day" "$rounds workouts, 0 wrong" "$(paid)"

# The original defect: a version is moved back in time while scoring runs (with its guard switched off, as above).
for n in $(seq 1 "$rounds"); do
  for _ in 1 2 3; do score "$n"; done
  q -c "update public.scoring_rule_versions set active_from = case when active_from is null then timestamptz '2026-05-15' end where version = 'v2'" &
  for _ in 1 2 3; do score "$n"; done
  wait
done
check "a version is backdated while scoring runs" "$rounds workouts, 0 wrong" "$(paid)"
q -c "update public.scoring_rule_versions set active_from = null where version = 'v2'" -c "alter table public.scoring_rule_versions enable trigger user"

# Six phones report the same deleted record. The points go back once.
q >/dev/null <<SQL
insert into public.workout_sessions (id, user_id, client_session_id, activity, state, started_at, ended_at, active_seconds, home_timezone, local_date, origin)
  values ('00000000-0000-4000-8000-0000000c2001', '$u', gen_random_uuid(), 'yoga', 'submitted', now() - interval '5 hours', now() - interval '4 hours', 3600, 'UTC',
          (now() - interval '5 hours')::date, 'imported');
insert into public.workout_evidence (session_id, provider, external_record_id, source_bundle_id, started_at, ended_at, overlap, hr_samples, hr_minutes, hr_min, hr_avg, hr_max)
  select id, 'healthkit', 'HK-GONE', 'com.example', started_at, ended_at, 1, 500, 58, 80, 110, 140 from public.workout_sessions where id = '00000000-0000-4000-8000-0000000c2001';
insert into public.workout_metrics (session_id, metric, value, source, provenance)
  values ('00000000-0000-4000-8000-0000000c2001', 'platform_overlap', 1, 'healthkit', 'synced'), ('00000000-0000-4000-8000-0000000c2001', 'hr_coverage', 0.97, 'healthkit', 'synced');
SQL
for _ in 1 2 3 4 5 6; do
  q -c "select set_config('request.jwt.claims', '{\"sub\":\"$u\",\"role\":\"authenticated\"}', false)" -c "select public.health_records_removed(array['HK-GONE'])" >/dev/null 2>>"$errors" &
done; wait
check "six phones withdraw one record" "0 points, 2 rows" \
  "$(q -c "select sum(points) || ' points, ' || count(*) || ' rows' from public.points_ledger where source_id = '00000000-0000-4000-8000-0000000c2001'")"

# Points are paused, eight days are recorded, and afterwards several people release them while phones keep asking.
q >/dev/null <<SQL
select public.set_competition_switch('points_paused', 'true', 'Parallel check', 'Script');
insert into public.workout_sessions (id, user_id, client_session_id, activity, state, started_at, ended_at, active_seconds, home_timezone, local_date, origin)
  select ('00000000-0000-4000-8000-0000000c300' || n)::uuid, '$u', gen_random_uuid(), 'yoga', 'submitted', t, t + interval '1 hour', 3600, 'UTC', t::date, 'imported'
  from generate_series(1, 8) n, lateral (select timestamptz '2026-08-01 10:00+00' + n * interval '1 day' as t) x;
insert into public.workout_evidence (session_id, provider, external_record_id, source_bundle_id, started_at, ended_at, overlap, hr_samples, hr_minutes, hr_min, hr_avg, hr_max)
  select id, 'healthkit', 'HK-' || id, 'com.example', started_at, ended_at, 1, 500, 58, 80, 110, 140 from public.workout_sessions where id::text like '%c300_';
insert into public.workout_metrics (session_id, metric, value, source, provenance)
  select id, m, v, 'healthkit', 'synced' from public.workout_sessions, (values ('platform_overlap', 1), ('hr_coverage', 0.97)) x (m, v) where id::text like '%c300_';
SQL
check "nothing is paid during a pause" "0 paid, 8 waiting" "$(q -c "select (select count(*) from public.points_ledger where source_id::text like '%c300_') || ' paid, ' || count(*) || ' waiting' from public.scoring_waiting_days")"
q -c "select public.set_competition_switch('points_paused', 'false', 'Parallel check', 'Script')" >/dev/null
for n in 1 2 3 4 5 6 7 8; do
  q -c "select public.score_day('$u', date '2026-08-01' + $n)" >/dev/null 2>>"$errors" &
  [ $((n % 2)) = 0 ] && q -c "select public.release_waiting_days(true, 'Parallel check', 'Script')" >/dev/null 2>>"$errors" &
done; wait
check "waiting days are released by several people at once" "8 workouts, 0 wrong" \
  "$(q -c "select count(*) || ' workouts, ' || count(*) filter (where p <> 225 or n <> 1) || ' wrong' from (select sum(points) p, count(*) n from public.points_ledger where source_id::text like '%c300_' group by source_id) x")"

# A season is being closed while evidence changes. Scoring waits for it, then leaves the closed season alone.
q -c "begin" -c "select public.finalize_season('2026-summer', false)" -c "select pg_sleep(2)" -c "commit" >/dev/null 2>>"$errors" &
sleep 0.7
q -c "delete from public.workout_metrics where metric = 'hr_coverage' and session_id = '00000000-0000-4000-8000-0000000c1001'" -c "select public.score_day('$u', '2026-06-02')" >/dev/null
wait
check "evidence changes while its season closes" "225, closed" \
  "$(q -c "select sum(points) || ', ' || (select case when finalized_at is null then 'open' else 'closed' end from public.competition_periods where id = '2026-summer')
           from public.points_ledger where source_id = '00000000-0000-4000-8000-0000000c1001'")"

check "no connection was refused" "" "$(sort -u "$errors" | head -5)"
exit "$failed"
