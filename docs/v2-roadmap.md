# Squad Six v2: roadmap and implementation checklist

Started 2026-12-17 from Caleb's product brief ("free core, Nutrition subscription, four seasons, monthly
recognition, commitments, simplified workouts, multi-wearable, home gyms, onboarding v6"). This file is the
**persistent checklist**: every feature PR ticks its own lines here. A later session should read this first.

These decisions **replace** earlier ones where they conflict: Squad Six Pro, the January–December season,
"world" boards, Apple Watch-only onboarding, the 10-tile workout picker. Rules that still stand: hard rules in
`CLAUDE.md` (points server-authoritative, no fabricated data, city at most for teammates, migrations only, no
production competitive scoring, prize campaigns or live purchases without Caleb's sign-off).

Legend: `[ ]` not started · `[~]` in progress / partly done · `[x]` merged into `dev` · `(PR #n)`

## What exists today (review, 2026-12-17)

| Area | Today | Reuse / change |
|---|---|---|
| Monetization | No purchase code at all (no RevenueCat SDK, no entitlements table). "Pro" exists only as the last onboarding screen (`paywall` step, v3–v5) and in docs/terms/FAQ copy | Copy + onboarding change; Nutrition entitlement is new |
| Scoring | Rule v1, ledger with unique keys, daily schedule, merge, review, 24 h rescore. `points_ledger.season` = calendar year of the workout's home-timezone `local_date` | Keep the formula and ledger. Periods are computed from `local_date`; `season` stays as a legacy column |
| Standings | `squad_standings` / `athlete_standings(season int, scope city|country|world)`, top 50, `rank()` ties, no offset | New period-based functions; old ones kept for installed app builds |
| Cities | GeoNames list, `athlete_home_cities` / `squad_home_cities` keyed by calendar year | Re-key to season start dates |
| Challenges | Weekly tiers + squad week, awards idempotent | Unchanged; challenge points count in the period of their ledger date |
| Achievements | None (milestones computed on the phone; "certified" mark only) | New |
| Weekly goal | `profile_private.weekly_commitment`, streaks in `my_progress`, `squad_week_goals()` | Base for Most Consistent / Perfect Month and squad commitments |
| Workouts | 10 activities, mobile `ACTIVITIES` list, Gym (strength) flow with set log | Picker → Strength / Calisthenics + "Log another activity" |
| Imports | HealthKit only; raw HK type stored in `workout_evidence.activity` but never shown; unknown types become "Other" | Show the recognised name |
| Health | `EvidenceProvider` interface, HealthKit implementation; Health Connect = constants only | Provider registry + Health Connect adapter |
| Location | GPS routes owner-only; no gyms, no place search, cities have no coordinates | New saved-places model, on-device only coordinates |
| Onboarding | Versioned JSON flows in `onboarding_flows` (v5 active), local resume, server `save_onboarding_progress` unused | New v6 flow |
| Nutrition | Complete diary, USDA foods, barcode (Open Food Facts), AI scan route (Claude Haiku 5.5, 40/day) waiting for `ANTHROPIC_API_KEY` | Becomes the paid product; entitlement gates AI scans first |
| Scheduler | `pg_cron` + `pg_net` already used for push | Season/month finalization job |
| Production | Scoring switched **off** (`active_from` null). 0 ledger rows | Nothing to migrate in production; staging has test data |

## Decisions made in this plan (documented defaults; Caleb can change)

1. **Periods come from the workout's date, not the server clock.** Every ledger row already has `local_date`
   (the athlete's home-time-zone date when the workout started, locked at start). A row belongs to the month and
   season containing that date. Delayed syncs and late imports therefore land in the right period, and daylight
   saving never moves a workout.
2. **Season ids** are `YYYY-winter|spring|summer|fall`, where YYYY is the year the season ends (Winter 2027 =
   2026-12-01 → 2027-02-28). Month ids are `YYYY-MM`. Display names are built from type + year, so regional names
   can be added later without changing ids.
3. **Finalization (official close)** happens once the period is over everywhere and late data can no longer
   arrive: months close 8 days after their last day (7-day import window + 1 day), seasons 14 days after (the
   review window documented in the scoring proposal). Until then standings are shown as provisional.
4. **Ties:** rankings show shared ranks. For awards and trophies, ties are broken by (1) points, (2) the earlier
   date on which the final total was reached, (3) otherwise co-winners: both get the title. Never by name or id.
5. **Scopes:** My Squad, My City, National (country of the competition city). No world, no state boards.
   Installed app builds that still ask for `world` keep working until they update.
6. **City/country for a season** is fixed per season: a change after earning points in a season applies from
   the next season (same rule as today, now at season boundaries instead of January 1).
7. **Squad points** stay with the squad where they were earned (unchanged). Squads rank from 4 members.
8. **Nutrition entitlement** is stored server-side (`entitlements` table written only by the RevenueCat webhook
   or an operator). Until RevenueCat is live, nobody is charged and the AI scan stays limited by the free daily
   allowance decided with Caleb; nothing pretends a purchase happened.

## Workstreams, in dependency order

Each line is one feature branch → one PR into `dev`.

### 1. Free core and monetization copy — `feature/free-core`
- [x] This roadmap and checklist
- [x] CLAUDE.md, architecture, mvp-plan, scoring-proposal, data-integrity, database-schema, PRODUCT.md: Pro removed,
      Nutrition subscription, no pay-to-win, monthly drawings dropped
- [x] Web: FAQ, terms (free to compete, Nutrition never affects points), privacy (food diary, meal photos,
      Anthropic, Open Food Facts, RevenueCat for Nutrition); policy date 2026-12-17
- [x] Confirm no code-level premium gates exist (none: no entitlements, limits or paywall logic in code)
- [x] Onboarding flow v6 (copy only, works on installed builds): Pro offer → "Free to compete. Always." /
      "Continue for free". The "Explore Squad Six Nutrition" secondary action arrives with workstream 16,
      so it never points at a screen that doesn't exist. Later onboarding changes become v7+

### 2. Four-season competition engine — `feature/four-seasons`
- [x] `competition_season(date)` / `competition_month(date)` SQL + `packages/shared/src/seasons.ts` mirror, tests
      for every boundary, Winter across years, leap years
- [x] `competition_periods` table (id, kind, name, type, year, starts_on, ends_on, status, finalized_at), RLS, pgTAP
- [x] Ledger indexes on `local_date`; legacy `season` column kept
- [x] Season-keyed home cities (athlete + squad), migration of existing rows
- [x] App copy: Home, Standings, Profile season card, squad panel, join request, onboarding "weeks left" (onboarding flow JSON wording still says January–December: next onboarding version, workstream 15)
- [x] Fix `social_profile` / `social_squad` using the UTC year

### 3. Monthly and seasonal leaderboards — `feature/period-leaderboards`
- [x] `leaderboard(board, scope, period, page)` RPC: athletes/squads × squad/city/national × this month, last month,
      this season, all time, archived seasons; paging, my row, nearby, gap to next, previous rank / movement
- [x] Standings screen filters + scopes; loading/empty/error states
- [x] pgTAP: monthly reset keeps season, season keeps lifetime, ties, city change, squad change, hidden users

### 4. Scoring integrity audit — `feature/scoring-integrity`
- [x] Written audit (docs/scoring-integrity.md) of each threat in the brief with current protection and gap
- [x] Fixes found by the audit: squad hopping (7-day wait to join a different squad), past boards keep the
      membership they had. Cross-source duplicates and overlaps across devices were already protected.
      Decisions A (squad size) and B (partial overlaps) are open for Caleb

### 5. Achievements and trophy cabinet — `feature/achievements`
- [x] `achievement_definitions`, `athlete_achievements`, `squad_achievements` (idempotent keys, criteria version,
      scope, period, stats snapshot), featured badge on profile, privacy setting
- [x] Trophy Cabinet on profile and squad page; badge next to names (profile, members, leaderboards, feed, chat)
- [x] Milestones and Founding Athlete (first 1,000 qualifying, configurable)
      Done 2026-12-19:
      - Awarded by the server when a workout is accepted, never by the phone. Replaces the phone-side milestones.
      - Existing athletes were backfilled.
      - The cabinet is on your profile, athlete pages and squad pages, and each award opens a "how and when"
        screen.
      - The badge shows next to names in Social, comments, follower lists, athlete rankings, squad lanes and
        chat.
      - "Show my achievements" is in Settings.
      - Monthly awards (7) and championships and the Hall of Fame (8) will write into these same tables.

### 6. Squad commitments and custom rules — `feature/squad-commitments`
- [x] Squad weekly expectation, preferred days, group days, rest days, up to 5 rules, voluntary social consequence
      text; shown before joining; change notices + acknowledgement; report a rule; reminders
- [x] Never touches points
      Done 2026-12-19:
      - The captain edits commitments from the squad's Activity view. They show on the invite screen and the
        squad's page before joining.
      - Every change notifies members. A change to the expectation, a rule or the consequence asks them to
        agree again; not agreeing changes nothing.
      - Rules pass the word filter and can be reported to the moderation page.
      - Group-day and Thursday reminders are opt-in per squad, and each member can turn them off.
      - No payments, debts or point effects anywhere (pgTAP checks scores are untouched).

### 7. Monthly recognition engine — `feature/monthly-awards`
- [x] Eight awards with configurable qualification (versioned), finalize job, duplicate prevention, co-winners
- [x] Shown in cabinet, notifications
      Done 2026-12-19:
      - The eight are Athlete of the Month, Most Consistent, Most Improved, Rookie of the Month, Perfect Month,
        Squad of the Month, Most Improved Squad and Unbroken Squad.
      - They are defaults chosen in this PR, because the brief's list wasn't saved; Caleb can rename or retune
        them. Rules and thresholds are in docs/database-schema.md.
      - Each month closes 8 days after it ends (hourly job). The competitive ones are won per city and nationally,
        however few compete (Caleb, 2026-12-19: no minimum). Exact ties give co-winners.
      - They show in the cabinet as "October 2026 · Denver". Winners get an "Awards" notification, which can be
        turned off in Settings.

### 8. Season close, Hall of Fame and archives — `feature/season-archive`
- [x] Transactional idempotent finalize: snapshot standings, championships (city/national 1–3), archive
- [x] Hall of Fame and archived season screens
      Done 2026-12-19:
      - A season closes 14 days after it ends (the hourly job now closes months and seasons). Its city and
        national standings are frozen, and past-season boards read the frozen copy.
      - Championships: City / National Champion, Runner-up and Third, for squads and athletes. Given however few
        compete (no minimum, Caleb 2026-12-19); anyone with a workout still in review is skipped.
      - Hall of Fame screen, opened from Standings.
      - Past months and seasons say "provisional until …" or "final results".

### 9. Season recaps and sharing — `feature/recaps-sharing`
- [x] Individual + squad recap data, share cards with user-chosen fields, invite links, no private data
      Done 2026-12-19:
      - `season_recap` and `squad_season_recap` (squad totals only). The Season recap screen opens from Profile
        and from the squad's Activity view.
      - Choose a season, switch each number on or off (ranks start off), then share the card as a picture.
      - The squad recap has an "Invite someone" button that sends the squad's invite link.
      - Moved `shareCardImage` to `lib/share-image.ts`, so workout cards and recaps share one copy.

### 10. Sponsored reward infrastructure — `feature/sponsored-rewards` (ON HOLD)
**On hold (Caleb, 2026-12-19):** not being built yet. Prizes start only once Squad Six has many users.
- [ ] Operator-only tables, published/confirmed gates, hierarchy allocation separate from rankings, disabled by default

### 11. Training program journey (corrected 2026-12-18) — `feature/workout-picker` (#199)
- [x] One way in: the Gym "start your journey" setup, now asking "What do you train with?" (Full gym / Bodyweight)
  and, for bodyweight, the equipment (pull-up bar, dip bars, bands, rings, parallettes, vest). Saved in strength
  prefs (`method`, `equipment`); later visits open on today's session. No category picker.
- [x] Calisthenics workouts = strength scoring, named via `start_workout(variant)` → `activity_name`
- [x] No manual starts for runs, rides, swims, HIIT, yoga, other (Home, Profile, picker removed)
- [x] `feature/remove-manual-activities`: delete the now-unreachable plan-workout / quick-start / guided sessions /
  live GPS + step tracking and the background-location permission (imports and history unaffected)
- [x] `feature/workout-names`: names on Social cards, squad chat cards, push notifications and the Home squad glance (existing cards backfilled). No recaps exist yet; when they are built they use `activity_name` too
- [x] `feature/exercise-catalog`: levels, ladders (push-up, pull-up, row, squat, dip, core, pike), 28 new exercises (bodyweight,
  plus band pull-apart) with their own instructions, coverage report `docs/exercise-catalog.md` (generated, test-enforced). Video
  gap for bodyweight needs YMove (deferred, Caleb's call)
- [x] `feature/program-engine`: three levels, five goals, weekdays (pre-filled from onboarding), minutes, split,
  priorities, limitations; A/B session templates, splits for 2–6 days, exercise counts 4–6/6–8/6–10 fitted to
  the minutes, weekly per-muscle cap; day states (first, today, rest, done, missed, returning). Rules and
  sources: docs/training-programming.md; samples A–H: docs/program-samples.md (both generated/test-enforced)
- [x] `feature/calisthenics-programming`: ladder steps worked out from logged sets (move up when every set
  reaches the top; never more than one level above experience, never to missing equipment or a limitation),
  equipment variants, "moved up"/"why it stops here" lines on the card, 12-week simulation in
  docs/program-samples.md
- [x] `feature/adaptive-progression`: same weight after one short session, ~10% off after two, ease back in
  after 14 days (lighter, one set fewer), ladder step-down, missed sessions change nothing; "Always use another
  exercise" and "This hurts" overrides with undo; a reason on the card for every change; simulation in
  docs/program-samples.md; privacy policy covers program settings (2026-12-19)

### 12. Imported workout names — `feature/import-names`
- [x] Store and show the recognised activity everywhere workouts are listed (#197, #201)

### 13. Multi-provider health layer — `feature/health-providers` (ON HOLD)
**On hold (Caleb, 2026-12-19):** Android (Health Connect) waits until the Android app is being built.
- [ ] Provider registry, normalized record, Health Connect adapter (needs native module + Android device)

### 14. Home gym registration — `feature/home-gyms`
- [x] Training environment, saved places (coordinates on device or owner-only), optional location verification
      Done 2026-12-19:
      - Settings → Where you train: environment (gym, home, outdoors or a mix) and up to 5 places (name and
        kind, owner-only).
      - The gym check is opt-in per place: the spot is saved in the phone's keychain and one reading is taken at
        workout start. The server gets only "checked" (accepted within 2 h of the start) and it never earns points.
      - Past workouts show and let me choose the place.
      - Added `expo-location` (while-in-use only, no background or motion), so a **new development build** is
        needed. The privacy policy is updated (Caleb chose the location check, 2026-12-19).

### 15. Onboarding v6 — `feature/onboarding-v7` (shipped as flow **v7**: v6 was the free-to-compete copy)
- [x] Wearable question, training environment, commitments, free explanation, Nutrition intro, server-side resume
      Done 2026-12-19:
      - The watch question covers any watch or tracker.
      - New "Where do you mostly train?" question, saved as the training environment.
      - New "What you're signing up for" commitments screen.
      - The free-to-compete screen is kept, with a new optional Nutrition intro before it.
      - Once signed in, progress is saved to the account, so another phone carries on.
      - Only screen types installed builds know. The `other_tracker` Apple Health button and server resume need
        the app update.

### 16. Squad Six Nutrition subscription — `feature/nutrition-subscription`
- [x] Entitlements, configurable price display, AI scan gating, RevenueCat webhook (inactive until keys/products)
      Done 2026-12-19, all **off**:
      - Tables `entitlements`, `revenuecat_events` and `nutrition_settings`.
      - `POST /api/revenuecat` answers 503 until `REVENUECAT_WEBHOOK_AUTH` and `SUPABASE_SECRET_KEY` are set.
      - The scan allowance comes from the settings: 40 for everyone while off, as before.
      - Nutrition goals shows the status line.
      - Still needed to go live, all Caleb's: store products, the RevenueCat project, the free and member
        allowances, the price, then the in-app purchase screen (RevenueCat SDK) and sign-off.

### 17. Marketing site and pricing — `feature/site-v2`
- [x] Seasons, free core, Nutrition pricing, wearables wording, FAQ
      Done 2026-12-19 (copy only, no redesign):
      - Home page: a new Pricing section ("Free to compete. Always."; Nutrition shows `site.nutritionPrice`,
        "Coming soon" until set) and a "When do seasons start?" answer.
      - Evidence diagram and copy: gym sets, Apple Health workouts and heart rate. Phone GPS and steps were removed
        on 2026-12-18.
      - The watch card and FAQ cover any tracker that syncs to Apple Health.
      - Support: the location answer and the deletion list are updated.
      - Open for Caleb: the Google Play "coming soon" badges and the Android FAQ answer while Android is on hold.

### 18. Integration and regression — `feature/v2-integration`
- [x] Full journeys, docs sweep for conflicting references
      Done 2026-12-19:
      - `supabase/tests/v2_journey.test.sql`: onboarding v7 → squad by invite → scored gym workouts → boards →
        month and season closed → awards, Hall of Fame and recaps agree. It also checks that Nutrition and
        training places never change points.
      - Found and fixed:
        - recap titles listed a city and a national monthly award as the same line twice (now "(national)");
        - five pgTAP files depended on the hourly close job not having run yet (they now reopen periods inside
          the test);
        - onboarding's "How Squad Six works" still promised GPS, a world board and a Jan–Dec season (flow v8,
          copy only).
      - Docs sweep: CLAUDE.md, README, PRODUCT.md, architecture, schema, data-integrity, health, MVP plan,
        scoring and nutrition proposals, testing and setup docs, the privacy policy (Apple Health imports) and
        the terms.
      - Left for Caleb: the Android / Google Play wording on the site, support page and terms.

## External dependencies (cannot be finished in this environment)

| Dependency | Blocks | Owner |
|---|---|---|
| App Store / Play subscription products, RevenueCat project and keys | Live Nutrition purchases | Caleb |
| `ANTHROPIC_API_KEY` on Railway | AI food recognition | Caleb |
| Android device + Health Connect dev build | Verifying the Health Connect adapter | Caleb |
| Production scoring sign-off (`set_scoring_active`) | Any points, standings or awards in production | Caleb |
| Sponsors, official rules, legal review | Any physical reward | Caleb |
| Final visuals and badge artwork | Visual redesign (separate agent) | Design |

## Progress log

- 2026-12-17: review done, plan written (`feature/free-core`).
- 2026-12-18: #194 free core, #195 season calendar and #193 moderation merged; #196 Vite advisory fix merged.
  `feature/season-boards` (leaderboards, season cities, app switch-over) and #197 (imported activity names) opened.
