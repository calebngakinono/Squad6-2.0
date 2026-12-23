# Scoring integrity audit

Audit of the competitive scoring against the threats listed in the v2 brief (§6 "Audit scoring fairness" and
§14 "Multi-brand wearable support"), done 2026-12-19 against the code on `dev`. For each threat: what protects
against it today (with the place in the code), whether a gap was found, and what was done.

Scoring rules themselves are in [`scoring-proposal.md`](scoring-proposal.md) and are unchanged: the 170-point
baseline, verification and performance bonuses, and the daily schedule (100 % / 50 % / 0).

## Summary

- **Fixed in this PR** (`supabase/migrations/20261219010000_scoring_integrity.sql`, tested in
  `supabase/tests/scoring_integrity.test.sql`):
  - **Squad hopping:** someone who leaves a squad now waits 7 days before asking to join a different one.
  - **Past boards** keep the squad membership they had at the end of the period. Squads that have since
    closed still appear in the periods they competed in.
- **Decisions for Caleb:** two, at the end of this document. Nothing in them is a live exploit today.
- **Everything else** was already protected. The table says where.

## Threats

| Threat | Protection today | Where | Result |
|---|---|---|---|
| **Duplicate workouts** (retries, double taps) | Starting is idempotent on `client_session_id`. The ledger holds one history per session whatever the rule version (2026-12-23; before that, a second version dated in the past would have paid old workouts again) | `workout_sessions.sql`, `scoring_engine.sql` | ✅ Protected |
| **Repeated imports** of the same record | One Apple Health record backs one workout, ever, across all users. Importing it again returns the existing workout; another person's use is refused (`evidence_already_used`) | `import_workout` (`heart_rate_recheck.sql`) | ✅ Protected |
| **Same workout from several sources** (watch + Strava copy, two phones) | An import that overlaps at least half of a workout the person already has is answered with that workout, not scored again. A per-person lock serializes imports, so two devices at once can't both get in | `import_workout`, advisory lock `workout:<user>` | ✅ Protected |
| **Overlapping sessions** | One active live session per person. A live workout picks up the watch record as evidence (it can't also be imported). Overlap below half of the shorter workout is allowed: see decision B | `workout_sessions.sql`, `import_workout` | ✅ Protected (one decision noted) |
| **Workout splitting** | Same-activity workouts starting within 2 hours of the previous one ending are merged and scored once. Daily schedule: 100 %, then 50 %, then 0 | `scoring_engine.sql` (`merge_gap_min`, `daily`) | ✅ Protected |
| **Unreasonable durations** | A workout can be open at most 12 hours (`workout_max_open`). Imports longer than that are refused. Effort points stop growing at 60 minutes. Below 20 minutes (15 for HIIT) no base points | `workout_sessions.sql`, `scoring_engine.sql` | ✅ Protected |
| **Manually entered workouts** | Hand-typed Apple Health records (`wasUserEntered`) are refused as evidence and as imports. A timer-only workout earns 0 (Caleb, 2026-11-10). Imports also need watch data (heart rate ≥ 70 % with varying readings, or a route) | `workout_evidence.sql`, `import_workout` | ✅ Protected |
| **Multiple connected devices** | Verification counts evidence *categories* (location, motion, heart rate, platform record, live set log), not devices. A second watch adds nothing | `scoring_engine.sql` | ✅ Protected |
| **Device ownership advantage** | Capped by design: a watch is worth at most 20 points of verification on an identical workout (about 8 %). Phone-only workouts reach the full 170 base | `scoring-proposal.md` §2 | ✅ Accepted by design (approved 2026-11-10) |
| **Different squad sizes** | Squads rank only from 4 members. A squad's total is the sum of what its members earned while in it, so a full squad of six can outscore a squad of four | `leaderboard()` | ⚠️ Decision A |
| **Squad hopping** | Points stay with the squad they were earned in. Before this PR, one strong athlete could boost several squads in a month by leaving and joining. **Now:** after leaving a squad that carries on, asking to join a *different* squad waits 7 days. Returning to the same squad, being removed by the captain, or the squad closing are exempt, and starting your own squad is never held back | `request_to_join`, `squad_switch_wait()` | 🔧 **Fixed** |
| **City switching** | An athlete's new city counts this season only until they have points this season, then from next season. A squad's new city always starts next season | `four_seasons.sql` (season-keyed home cities) | ✅ Protected |
| **Leaving and rejoining squads** | Points earned stay with the squad that was current when the workout started (`squad_id` locked at start). Leaving never moves or removes points. Deleting an account keeps the squad's points (the ledger row loses the person, not the squad) | `workout_sessions.sql`, `account_deletion.sql` | ✅ Protected |
| **Retroactive manipulation** | A workout's day is locked at start in the home time zone. The home time zone can only change through `set_home_timezone`, which limits how often. Imports older than 7 days are refused. Corrections are reversing ledger rows, never edits. Months close 8 days after they end and seasons 14 days (roadmap decision 3); monthly awards are given only when a month closes (`finalize_month`) | `profiles_public_private_split.sql`, `import_workout`, `four_seasons.sql`, `monthly_awards.sql` | ✅ Protected |
| **Past boards changing afterwards** | Before this PR, a past month's squad board used today's membership: a squad that lost a member in December dropped off November's board, and a closed squad disappeared from it. **Now** membership and closing are taken as they were on the period's last day | `leaderboard()` | 🔧 **Fixed** |
| **Inactive squads** | A squad with 0 points in the period isn't listed (except to its own members). Squads under 4 members are listed but not ranked | `leaderboard()` | ✅ Protected |
| **Small or uncontested competitions** | Boards are fine with one entry. Titles and trophies are what matter. **Decision (Caleb, 2026-12-19): titles are given however few compete**; monthly awards and championships have no minimum (it can be set again per award in `criteria.min_competitors`). Physical prizes wait until there are many users | `titles_no_minimum.sql` | ✅ Decided |
| **Tied rankings** | Equal points share a rank. Within a tie, whoever reached the total first is listed first. For awards: points, then the earlier date the total was reached, then co-winners. Never by name or id | `leaderboard()`, roadmap decision 4 | ✅ Protected |
| **Easier personal or squad commitments** | The weekly commitment (personal) and squad week goals earn and cost no points; no scoring or challenge function reads them. Most Consistent (12 days), Perfect Month (3 a week) and Unbroken Squad (2 a week) use fixed thresholds, not a person's own commitment | `squad_week_goals.sql`, `monthly_awards.sql`; checked: `weekly_commitment` appears in no scoring, challenge or award migration | ✅ Protected |
| **Concurrent submissions** | Scoring takes a per-person lock (`score:<user>`) and re-scores the whole day in start order, so two workouts finishing together can't both take the 100 % slot. Challenge awards lock per person and week | `scoring_engine.sql`, `workout_review.sql`, `challenges.sql` | ✅ Protected |
| **Delayed synchronization** | Late evidence can raise verification within 24 hours (a separate adjustment row). A workout belongs to the period of its own date, not the date it arrived | `scoring_engine.sql`, `four_seasons.sql` | ✅ Protected |
| **Edited or deleted records** | Deleting an imported record in Apple Health within 7 days withdraws the workout and reverses its points. Apple Health edits arrive as a new record, which the overlap rule answers with the existing workout | `imported_workouts.sql` | ✅ Protected |
| **Imports treated as automatically verified** | They aren't. The record alone is never enough: watch data must pass too, otherwise the workout is personal activity with 0 points and the app says why | `import_workout` | ✅ Protected |
| **Client-submitted totals** | Clients never send points. Every award is a ledger row written by a database function. Athletes have no write privilege on scores, ledger or verification columns | `scoring_engine.sql`, RLS + column grants | ✅ Protected |
| **Modified app clients** | Not yet: App Attest / Play Integrity on scoring calls is planned (`scoring-proposal.md` §4). Server-side rules above don't depend on the client being honest, so this mostly blocks fake sensor data | — | 📋 Known, planned |

## Decisions for Caleb

These aren't live exploits. They are fairness choices, and the default stays until Caleb decides.

**A. Squad size.** Today a squad's total is the sum of its members' points, so six active members beat four
equally active ones by up to 50 %.

- Keeping the sum rewards recruiting a full squad, which is the product's core loop. A squad can't
  grow past six, and it needs four to be ranked.
- The alternative is ranking by points per member (average). That rewards small, very active squads,
  but a squad would *lose* rank by adding a newer, less active member, which works against recruiting.
- **Recommendation: keep the sum,** and say on the Standings screen that squads compete on their total.

**B. Partial overlaps.** Two workouts that overlap by less than half of the shorter one are both scored. A
real example is a watch workout left running into the next session.

- The daily schedule (100 % / 50 % / 0) already limits what this can gain.
- Lowering the threshold would start refusing legitimate back-to-back workouts.
- **Recommendation: keep it.**

## Rules carried into later workstreams

- **Monthly awards and season championships (5, 7, 8):** ~~need a minimum number of ranked competitors~~.
  Caleb, 2026-12-19: titles are given however few compete.
- **Consistency awards:** use fixed thresholds (e.g. a workout in 4 separate weeks), never the athlete's or
  squad's own weekly commitment.
- **Season archive (8):** snapshots final standings at finalization, so later account deletions or
  reviews can't rewrite a closed season. **Done** (`season_archive.sql`): closed seasons' city and national
  boards read `season_standings`; anyone with a workout still waiting for review that season can't take a title.
