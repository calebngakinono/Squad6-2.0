# MVP plan: Squad Six

Revised 2026-11-10 (pivot from Wrench AI). Target: **2026-12-09**. Status: **proposed**.

> Fitness consistency is easier when five people are counting on you.

## What must work on December 9

One real person on a real iPhone can: sign up → go through onboarding → create or join a squad → start a live
workout → pause, resume, finish (surviving an app restart) → see a transparent point breakdown → see their
squad's standing on the season leaderboard. Teammates see the activity. Nothing on screen is fabricated.

## Scope

| Priority | Feature | By Dec 9 |
|---|---|---|
| 1 | **Live workout sessions**: server state machine, timer, GPS for outdoor activities, set/rep logging, pause/resume, recovery, offline queue, device-neutral events (watch-ready) | ✅ |
| 2 | **Scoring, ledger, seasons, leaderboards**: Base + Verification + Performance ([proposal](scoring-proposal.md)), daily rules, no double awards, transparent workout summary, squad standings by home city / country / world **and individual rankings by the person's own city / country / world** (Caleb, 2026-11-22), year selector | ✅ (rules approved; production switch-on needs sign-off) |
| 3 | **HealthKit evidence** (post-workout matching, provider-independent design) | ✅ high priority |
| 3 | **Health Connect evidence** | ✅ once the Android device arrives; otherwise first item after Dec 9 |
| 4 | **Squads**: create, invite link, join request + approval, max six, roles, member activity | ✅ |
| 5 | **Challenges (official)**: individual tiered and squad participation challenges, evidence requirements, awards in the ledger, history | ✅ core types built 2026-11-18 (weekly tiers + squad week, explicit Join, 250/week cap; [scoring-proposal §10](scoring-proposal.md)). Deferred: activity-specific, squad collective km, seasonal/monthly events, ranked city events, a past-weeks history screen |
| 6 | **Auth and profiles**: email, Sign in with Apple, Google; public/private profile split; account deletion | ✅ |
| 7 | **Onboarding**: configurable, resumable, branching flow that runs before sign-up (15 screens: questions, personal gap and plan, account on 14, Pro offer on 15; Pro dropped 2026-12-17, replaced in onboarding v6); no invented stats or reviews | ✅ v3 flow 2026-11-19; final visuals from the designer |
| 8 | **Squad chat** (Caleb, 2026-11-22): realtime text, reactions, workout-summary shares, report/delete, in-app unread | ✅ at launch; photos, short videos and push notifications right after launch |
| 8b | **Solo experience** (Caleb, 2026-11-22): personal season card (points, workouts, goal streak, 12 weeks, milestones), Weekly tiers without a squad, People rankings | ✅ |
| 9 | Marketing site (one page) plus privacy policy, terms and support pages (App Store needs the privacy and support URLs) | ✅ built 2026-11-17 (`apps/web`) |
| 10 | ~~Pro~~ dropped 2026-12-17: the core is free. Squad Six Nutrition subscription (entitlements, RevenueCat sandbox) is tracked in [v2-roadmap.md](v2-roadmap.md) | no live purchases |
| After | **Nutrition** (Caleb, 2026-12-08): Nutrition tab replaces Challenges (moved into Squad); diary, USDA search, barcode, label photos, typed numbers, saved/recent meals, targets with a get-started setup, Fuel XP, optional water and weight, a weekly view. Photo/description estimates approved with Claude Haiku 5.5 (2026-12-08), live once the API key is set on Railway; rewards proposed, not built ([proposal](nutrition-proposal.md)) | built on `feature/nutrition`, after Dec 9 |
| Later | Progress Intelligence, Squad Leadership, Athlete Legacy, achievements beyond streaks, BLE heart-rate, watchOS app, cloud wearable APIs, camera verification, season prizes and monthly drawings (need funding and legal review), organization accounts, sponsored challenges | ❌ documented, not built |

## Schedule

| Week | Work | Done when |
|---|---|---|
| **Nov 10–16** | Phase 1: pivot docs; monorepo (`apps/web`, `apps/mobile`, `packages/shared`); Expo dev build with Supabase auth; schema foundation (profiles split); **device spike** | Staging still deploys; app runs on Caleb's iPhone; spike findings written |
| **Nov 17–23** | Squads (create, invite, join/approve, roles, limit of six), onboarding engine; (scoring rules approved Nov 10) | Two test accounts form a squad on staging |
| **Nov 24–30** | Live workout engine end-to-end: state machine, GPS, set logging, recovery, offline queue; evidence providers + HealthKit matching | Kill-the-app and airplane-mode tests pass on device; an Apple Health workout attaches as evidence |
| **Dec 1–5** | Scoring engine from approved rules, ledger, workout summary, season standings, leaderboards; official challenges (core types); marketing page | Every point on the summary traces to ledger rows; simulation scenarios pass as tests |
| **Dec 6** | **Feature freeze**: cut anything not solid | — |
| Dec 7–9 | Hardening, E2E and pgTAP coverage, production release (approved), TestFlight build, demo script, honest completion report | Prod live; TestFlight build installed |

**If time runs short, cut in this order:** chat → ranked/seasonal events → marketing polish →
squad challenges. The workout session, scoring, HealthKit evidence, squads and individual challenges stay.

## External blockers to track

| Blocker | Needed for | Status |
|---|---|---|
| Apple Developer Program membership | EAS iOS builds on device, TestFlight, Sign in with Apple, HealthKit entitlement | Caleb enrolling |
| Android test device | Health Connect, Android GPS foreground service | Caleb getting one |
| Onboarding storyboard designs (Fiverr designer) | Final onboarding screens and visual design | Placeholders until delivered |
| App Store / Play subscription products | Live Nutrition purchases | Not before release |
| Scoring-rules approval | Building the scoring engine (week 3) | ✅ Approved 2026-11-10: [scoring-proposal.md](scoring-proposal.md) |
| Google Play health-permissions review | Health Connect in a Play release | Not needed for internal testing |
| Legal review, funding, official rules | Any prize or drawing | Not before launch |
