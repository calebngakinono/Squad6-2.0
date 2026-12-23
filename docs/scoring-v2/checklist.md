# Scoring v2: implementation checklist

The persistent record. Every scoring PR updates its own row. Rules: [specification.md](specification.md).

**Always:** one branch from `dev` per PR, Caleb merges, nothing is activated, historical points are never recalculated,
migrations are only added. Full checks: `pnpm lint`, `typecheck`, `test`, `build`, `test:e2e`, `db:test`.
**A PR that needs an unmerged one** is a draft against `dev` that names its parent and links a child-only comparison.

## Overview (2026-12-23)

| # | What | Branch | PR | Needs | Status |
|---|---|---|---|---|---|
| 1 | A workout is paid under one version, once | `feature/scoring-one-history` | [#221](https://github.com/calebngakinono/Squad6-2.0/pull/221) | – | **In review**, CI passed |
| 2 | Four switches and a real pause | `feature/competition-switches` | [#223](https://github.com/calebngakinono/Squad6-2.0/pull/223) | 1 | **Draft** until 1 is merged |
| 3 | Reference model and comparison | `feature/scoring-reference` | [#222](https://github.com/calebngakinono/Squad6-2.0/pull/222) | – | **In review**, CI passed |
| – | These documents | `feature/scoring-v2-docs` | [#224](https://github.com/calebngakinono/Squad6-2.0/pull/224) | – | In review |
| 4 | Import integrity | `feature/import-integrity` | [#225](https://github.com/calebngakinono/Squad6-2.0/pull/225) | 1 | **Draft** until 1 is merged |
| 5 | Training days | `feature/training-days` | – | 1, 2, 3 | **Next**, once those are merged: it changes `score_day`, as 1 and 2 do |
| 6 | Evidence and counted minutes | `feature/evidence-v2` | – | 4, 5 | Not started |
| 7 | Day score | `feature/day-score-v2` | – | 5, 6 | Not started. One rule to confirm (spec, section 2) |
| 8 | Week | `feature/week-score-v2` | – | 7 | Not started. Highest technical risk |
| 9 | Lineups, eight places, squad points | `feature/squad-points` | – | 8 | Not started |
| 10 | Challenges by day, distance as achievement | `feature/challenges-by-day` | – | 8 | Not started |
| 11 | Month tables, season lock, ties | `feature/period-closing` | – | 2, 8, 9 | Not started. Two decisions open (spec, section 11) |
| 12 | Walk or run | – | – | 4, 6, Astra | Contract only: [frontend-integration.md](frontend-integration.md) |
| 13 | What people read | – | – | 8–11, Astra | Contract only: same document |
| 14 | Side by side on staging | – | – | 1–13 | Not started |
| 15 | Ready for ranked play | – | – | 14, Caleb | Not started |

## Details

### 1. One history (#221)
- **Scope:** switching rule versions paid a workout twice. Now one history per workout or challenge, whatever the version;
  start dates can't be moved into the past; closed seasons change only through a two-person correction.
- **Tests:** 46 new; the full suite on fresh and on closed periods; 15 broken protections all caught; parallel script in CI.
- **Migration:** `20261223010000`. Writes no points. Stops with nothing changed if doubled entries exist.
- **Undo:** a new migration with the old functions. Keep the unique rule.
- **Before production:** queries 1, 2, 3 and 5 of [production-checks.md](production-checks.md).
- **Outstanding:** flagged workouts from a closed season stay in the moderation queue and answer `season_closed` (PR 11).
- **Astra:** nothing.

### 2. Switches (#223)
- **Scope:** points, pause, ranked play, titles, long-day points and sponsored rewards are separate. All off.
- **Paused workouts:** saved; their days wait until a person pays them or leaves them unpaid.
- **Tests:** 56 new; 15 broken protections all caught; release by several people at once in the parallel script.
- **Migration:** `20261223020000`. Periods that started and hold points stay ranked with titles; the rest are practice.
- **Undo:** set `ranked_from` and `titles_from`.
- **Before production:** queries 2, 3, 6 and 7.
- **Outstanding:** on staging, boards from January count as practice unless the dates are set first.
- **Astra:** "Practice" label (PR 13).

### 3. Reference model (#222)
- **Scope:** v1 and v2 rules in TypeScript, for tests only. v1 is compared with the real database on every PR and nightly.
- **Tests:** 36; a planted mistake must be noticed. **Migration:** none. **Undo:** remove it. **Astra:** nothing.
- **Outstanding:** v2 has no database code yet, so **v2 in the database is unproven**. The model starts from counted minutes;
  turning evidence into minutes comes with PR 6.

### 4. Import integrity (#225)
- **Scope:** an import counts for the squad at the time of the *workout*, not of the sync; the record's own active time is
  stored; a late record is attached to the session it overlaps for 7 days instead of 24 hours.
- **Also:** the same for a workout started offline; a record sharing less than half with a workout is left alone.
- **Tests:** 25 new; 13 broken protections all caught.
- **Migration:** `20261223030000`. Replaces three functions, adds one column. Existing rows don't change.
- **Undo:** restore the functions. **Before production:** nothing beyond PR 1's checks.
- **Outstanding:** not tried on a real iPhone and watch. **Astra:** two sentences say 7 days; no layout.

### 5. Training days
- **Scope:** table `training_days`; each day goes to its version's engine; the ledger accepts `training_day` as a source;
  every reader of the ledger or `workout_scores` handles both.
- **Migration:** new table with RLS, one wider check. **Undo:** the table stays, unused. **Accept:** v1 still 0 differences.

### 6. Evidence and counted minutes
- **Scope:** spec sections 2 and 4, reason codes, speed holds, quiet flags. v1's evidence rules don't change.
- **Accept:** one test per line of the activity table; better evidence never lowers minutes. **Undo:** v2 isn't active.

### 7. Day score
- **Scope:** minutes together, midnight rule, 200 to 230, version `v2` **without a start date**.
- **Accept:** 0 differences against the model; splitting never pays.

### 8. Week
- **Scope:** four full, two half, Basic limit, places next to a closed season, ledger rows for differences.
- **Accept:** 20,000 athlete-weeks with 0 differences; any order gives the same result; sending everything twice writes 0 rows.

### 9. Lineups and squad points
- **Scope:** spec section 6: `squad_lineups`, `squad_season_people`, `squad_points`, granted places, a job that can catch up.
- **Accept:** the Ana and Ben example exactly; never more than 6 a week or 8 a season; removal never blocked.
- **Undo:** boards read the ledger as before. **Astra:** "counts from Monday", places used (PR 13).

### 10. Challenges by day
- **Scope:** new challenge versions from v2's start week; distance becomes an achievement; earned gold points stay.
- **Accept:** old gold unchanged, new gold gives 0. **Astra:** medal display.

### 11. Closing
- **Scope:** `month_standings`, season lock, ties.
- **Accept:** a review after a month closed changes the season, not the month's result. **Astra:** shared places on boards.

### 12 and 13. Phone motion and texts
Not built here, so nothing collides with the redesign. Needs an agreed place for the "Walk or run" row on Home, a new app
build and updated App Store privacy answers. The version with PR 13 must be out **before** v2 starts.

## Database against model

| | Compared | Matching | Differences |
|---|---|---|---|
| v1, on `dev` | 8,692 workouts | 8,692 | 0 |
| v1, after PR 1 | 17,402 workouts | 17,402 | 0 |
| v1, after PRs 1 and 2 | 4,258 workouts | 4,258 | 0 |
| v1, after PRs 1 and 4 | 3,258 workouts | 3,258 | 0 |
| v1, PRs 1 to 4 combined | 4,339 workouts | 4,339 | 0 |
| Same, with one planted mistake | – | – | 21, noticed as intended |
| v2 | **Not compared yet: the database code doesn't exist** | | |

**PRs 1 to 4 and these documents merged together locally (2026-12-23):** no conflicts, 1,256 of 1,256 database tests on fresh and on
closed periods, parallel script passed.

Known quirk, left alone: v1 rounds some exact halves down when a workout is under an hour, because it cuts off decimals of a
minute. v2 calculates in whole seconds.

## Found on the way, not changed

- `supabase/demo/staging-demo.sql` fails on `dev`: `squad_home_cities.from_date` has been missing there since four seasons.

## Approvals needed from Caleb

1. Merging each PR.
2. The three open questions in the [specification](specification.md), section 11.
3. Someone to run the [production checks](production-checks.md) before #221 or #223 go beyond staging.
4. Later, each separately: v2's start date, ranked play, titles.
