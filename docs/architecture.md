# Architecture

Revised 2026-11-10 for the Squad Six pivot. Status: **proposed — approved when the pivot PR merges.**

## The short version

- A **mobile app** (Expo) is the product. A **Next.js web app** is the marketing site plus a few server-only
  endpoints. Both talk to one **Supabase** project per environment.
- **Rules live in Postgres.** Starting a workout, finishing it, scoring it and joining a squad are database
  functions that run inside a transaction. Whatever a client sends, the database decides what is allowed.
  That is what makes points trustworthy without a separate backend server.
- The **existing deploy pipeline stays**: merge to `staging` or `main` → migrations → Railway deploy of the
  web app → health check. Mobile builds go through EAS (Expo's build service).

```
iPhone (Expo app; Android on hold)             Browser
 ├─ HealthKit (read)                            └─ Marketing site
 ├─ Location once at workout start (opt-in gym check)    │
 └─ RevenueCat SDK (purchases, not added yet)             │
        │ supabase-js: auth, RLS reads, RPC calls          │
        ▼                                                  ▼
 Supabase (Auth, Postgres + RLS, RPC functions)  ◄── Next.js on Railway
        ▲                                          (webhooks)
        └──────── RevenueCat webhook ──────────────────────┘
```

| Environment | Branch | Railway (web) | Supabase |
|---|---|---|---|
| local | any | `pnpm dev` | Docker |
| CI | PRs | — | disposable Docker DB |
| staging | `staging` | `staging` env (`web2`) | staging project (dashboard name still `wrench-staging`) |
| production | `main` (after Caleb approves) | `production` env (`web`) | production project (dashboard name still `wrench-prod`) |

## Repository layout

A pnpm workspace:

```
apps/mobile/       Expo app (screens, device integrations, offline queue)
apps/web/          Next.js: marketing site, privacy/terms/support pages, /api/health, webhooks
packages/shared/   Zod schemas, generated DB types, scoring-rule types, design tokens
supabase/          migrations, pgTAP tests (unchanged location: the deploy pipeline depends on it)
```

### The website (apps/web), since 2026-12-13

- **Homepage (`/`)**: one static HTML page in `src/home/page.ts`, served by `src/app/route.ts`. It is built on
  the design-taste-frontend kit, copied to `public/assets/` and loaded as plain files. It is not a React page
  because the kit's scripts change the page as it loads, and React would undo those changes.
- **Support, privacy, terms**: React pages in the `src/app/(docs)` route group with their own root layout
  (Tailwind, `globals.css`). Both halves share the app's dark palette, teal action colour and fonts
  (Barlow Condensed, Figtree in `public/fonts`).
- App screenshots in `public/screens` come from the app with demo data and are labelled "Demo" in the app.
  Retake them when a screen changes.
- The store badges are placeholders, not links. When a store listing goes live, turn its `<li class="badge">`
  in `src/home/page.ts` into a link to the listing, and update the e2e test that checks there are no store links.

## Where each kind of logic lives

| Logic | Lives in | Why |
|---|---|---|
| Who can read/write what | RLS policies + column privileges | Enforced for every client |
| Workout state changes, scoring, squad joins | Postgres functions (`security definer`, `search_path = ''`) | Atomic; client cannot skip steps |
| Device data (GPS, HealthKit, Health Connect, BLE) | Mobile app → validated by RPC | Only the phone can read it |
| Anything needing a secret or a webhook | Next.js Route Handlers | Secrets stay on the server |
| Scheduled jobs (expire stale sessions, season rollover) | `pg_cron` | No extra service to run |

## Live workout session engine

### States

```
            pause            finish
 active ─────────► paused ─────────► submitted ──► accepted
   ▲  ◄─────────     │                    │    └─► needs_review ──► accepted | rejected
   │    resume       │ finish             └──────► rejected
   │                 ▼
   └──── (no activity for N hours) ──► expired      cancel ──► abandoned
```

Every transition is one database function (`start_workout`, `pause_workout`, `resume_workout`,
`finish_workout`, `cancel_workout`). Each checks the current state and the session's `version`, so a stale
or out-of-order request is refused instead of corrupting the session.

### Tables (indicative)

- `workout_sessions`: id, user, activity type, `state`, `version`, server `started_at` / `ended_at`,
  `client_session_id`, computed active seconds, evidence summary, scoring-rule version.
  - **One active session per user**: a partial unique index on `(user_id) where state in ('active','paused')`.
  - **Idempotent start**: unique `(user_id, client_session_id)`. A retried "Start" returns the same session.
- `workout_session_events`: append-only log of start / pause / resume / finish with server time, client
  time and an `offline` flag. Active time is computed on the server from this log.
- `workout_metrics`: one row per measurement with `source` (gps, healthkit, health_connect, ble_hr,
  pedometer, manual) and `provenance` (`live`, `synced`, `manual`, `estimated`).
- `strength_sets`: exercise, reps or seconds held, weight (manual, labeled as such). Only sets ticked done are logged; the strength plan (suggested or custom exercises) stays on the phone (`apps/mobile/src/features/strength`).

### Failure handling

| Situation | Behavior |
|---|---|
| App killed or phone restarts | On launch the app asks for the user's active session and resumes the screen. |
| No network mid-workout | Every action becomes a command with its own id in an on-device queue (`expo-sqlite` key-value store, `apps/mobile/src/features/workout/queue.ts`), sent in order when online. The server clamps times to `[previous event, now]` and marks them `offline`. A version conflict refreshes and retries once; a refusal drops the command and rebuilds the local timeline from the server's event log. |
| Duplicate request (retry, double tap) | Same `client_session_id` / event id → same result, no second row. |
| Session forgotten | `pg_cron` moves sessions with no activity for N hours to `expired` (not scored, or scored with capped duration — a scoring-rules decision). |

A running timer alone never proves activity. It is the weakest evidence level.

## Tracking and evidence

Evidence decides **whether a workout is accepted** and sets a small **verification bonus** (0–30). The bonus
counts independent evidence *categories* (location, motion, heart rate, platform record, live set log, later
camera), never device brands, so phone-only users can reach most of it. Details and simulations:
[`scoring-proposal.md`](scoring-proposal.md). Platform specifics: [`health-integrations.md`](health-integrations.md).

| Source | Live? | MVP |
|---|---|---|
| Timer (server start/finish) | yes | ✅ always recorded; weakest evidence |
| Phone GPS / pedometer | — | removed 2026-12-18 (see below); kept only for workouts recorded by older builds |
| Strength set/rep logging | manual | ✅ labeled manual |
| HealthKit (iPhone) | **no**, after sync | ✅ after finish, look for an overlapping workout recorded by Apple Watch, Garmin, Strava etc. and attach it as evidence |
| Health Connect (Android) | **no**, after sync | on hold until the Android app is built (Caleb, 2026-12-19) |
| Bluetooth heart-rate strap | yes | stretch: standard BLE heart-rate profile (cheap path to the HR evidence category) |
| Apple Watch / Wear OS live data | yes | ❌ later: needs a native watch app |
| Garmin / Fitbit / Whoop / Oura / Polar cloud APIs | no | ❌ later: partner approval and webhooks |
| Live camera verification | — | ❌ deferred: privacy cost, weak reliability |


### Native workouts and imports (2026-12-18)

Squad Six records two kinds of workout itself, both strength workouts: **Gym** and **Calisthenics** (a bodyweight
program; `start_workout(variant => 'calisthenics')` names it). Their evidence is the live set log, plus a watch
record from Apple Health when there is one. Runs, rides, swims and other sports are not started in the app: they
are recorded by a watch or another app and imported from Apple Health (Health Connect later).

Live phone GPS and step tracking, guided run/ride/yoga plans and their screens were removed, with the location,
motion and background-task packages and permissions. The server keeps `add_route_points` /
`add_motion_samples` and the GPS/pedometer metrics so installed older builds keep working and old workouts keep
their measurements; remove them once no supported build sends them.

## Scoring engine

- `scoring_rule_versions`: versioned JSON config (base, verification table, activity-specific performance
  ramps and caps, eligibility minimums, daily schedule, merge rule). Only one version is active; changing rules
  means a new version. Approved values are in [`scoring-proposal.md`](scoring-proposal.md); §9 there lists what the
  engine covers today. Scoring is off until `set_scoring_active()` is run for an environment.
- `points_ledger`: append-only. Every row references a session (or other source) and a rule version, and a
  unique key `(source_type, source_id, rule_version, kind, revision)` makes double-awarding impossible (one
  `award` per source and version; each correction is a numbered `adjustment` row, never an edit).
- Athlete, squad and city totals are derived from the ledger, never stored as an editable number on a profile.
  Boards are computed on request by `leaderboard(board, scope, period)` for squads and athletes, by city and
  country, per month or season; a closed season reads its frozen `season_standings`.
- Months and the four seasons (Winter Dec–Feb, Spring, Summer, Fall; `competition_periods`) follow the user's
  **home timezone, locked at the moment a session starts**.
  Daily caps use the same rule.
- Approved formula (rule v1, 2026-11-10, see scoring-proposal.md): `Base 170 (eligible only) + Verification 0–30 + Performance 0–50`, maximum
  250. Weekly-goal points were dropped on 2026-11-10. Switching on production competitive scoring still needs
  Caleb's sign-off at release.
- **Challenges** (`challenges`, `challenge_participants`, `challenge_awards`): official, versioned, locked once
  started, open to everyone equally. Awards are ledger rows with a unique key per challenge, participant and
  tier. Squad custom rules and commitments never award competitive points.
- **Season archive:** standings and champions are frozen per season after a review period.
- **Watch-ready:** session events carry `device_id`, so a future watchOS app uses the same RPCs (see
  `health-integrations.md`).

## Subscriptions (Squad Six Nutrition only)

Since 2026-12-17 the whole competitive and accountability core is free. The only paid product is the optional
**Squad Six Nutrition** subscription, which pays for AI food recognition. There is no Squad Six Pro.

RevenueCat handles store purchases and restoration. Its webhook hits a Next.js Route Handler that verifies the
request and writes `entitlements` with the server key. Nutrition features check entitlements **in the database**,
not on the phone. Nothing competitive ever reads an entitlement: scoring, standings, challenges, awards and
reward eligibility are the same for everyone. Live purchases stay off until App Store / Play products and
sandbox testing are set up.

What is built (2026-12-19, `20261219100000_nutrition_subscription.sql`), all switched **off**:
- **`POST /api/revenuecat`** (`apps/web/src/app/api/revenuecat/route.ts`):
  - checks the Authorization header in constant time against `REVENUECAT_WEBHOOK_AUTH`;
  - validates the event with Zod;
  - calls `apply_revenuecat_event` with `SUPABASE_SECRET_KEY` (server-only);
  - answers 503 until both are set.
- **`apply_revenuecat_event`** (server key only) is idempotent by event id and ignores events older than the
  last one applied. Its outcomes:
  - purchase, renewal and similar events: on until the expiry date;
  - cancellation or billing problem: on until expiry, but won't renew;
  - expiration: off;
  - transfer: access moves to the new account;
  - an id that isn't a Squad Six user: ignored.

  Each event is also stored once in `revenuecat_events`, which clients can't read.
- **`nutrition_settings`** (one row, operator-only):
  - `subscriptions_live` (off);
  - `free_daily_scans` and `member_daily_scans` (40 and 40);
  - `price_label` (the text the app shows);
  - `accept_sandbox`: off in production, on for staging tests.
- **`begin_food_scan`** takes its daily allowance from these settings. While off, everyone keeps 40 a day,
  exactly as before.
- **The app** shows status and today's estimates in Nutrition goals (`nutrition_access()`) and never offers a
  purchase. Purchases in the app (RevenueCat SDK, paywall) come once store products exist; the app must
  identify people to RevenueCat by their Squad Six user id.

## Food estimates (Nutrition)

`POST /api/food-scan` in `apps/web` (server-only, on Railway with the rest of the website) takes a shrunk
JPEG or a short description with the caller's Supabase token. It counts the request with `begin_food_scan`
(40 a day), asks a vision model (Claude Haiku 5.5 by default, `FOOD_SCAN_MODEL` to change) for food names,
USDA search phrases, grams and confidence as structured output, and checks the answer with Zod. The model
never returns nutrients: the phone matches each food to `foods` and computes them. The one exception is
`kind: "label"`, a photo of a nutrition panel: the model copies the printed values, `toLabelResult` refuses
readings that can't add up, and the person checks them before saving. Without
`ANTHROPIC_API_KEY` the endpoint answers 503 `scanning_off` and the app offers search, barcode and typed
numbers instead. Barcodes go from the phone straight to Open Food Facts. See
[nutrition-proposal.md](nutrition-proposal.md).

## Privacy model

- Exact location (GPS tracks, coordinates) is owner-only, always. Teammates and leaderboards see city at most.
- Profiles split into a public part (display name, avatar, city) and a private part (measurements, timezone,
  goals) with separate RLS.
- Users can delete their account in Settings. `delete_my_account()` (a database function, one transaction) hands
  over captaincy, removes the auth user and everything personal, and keeps squad ledger rows anonymized.
- Collect only what the feature in use needs. Health data is read only when the user grants permission.
