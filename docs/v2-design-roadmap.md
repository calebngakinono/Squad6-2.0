# Squad Six v2.0.0 • production redesign

Approved direction **D · The Hybrid**. Start here after handoff. This ledger tracks presentation separately from the [functional roadmap](v2-roadmap.md). [Design system, component inventory and gallery](../apps/mobile/DESIGN.md) · [workflow](workflow.md) · [deployment](deployment.md) · [accessibility and QA](testing-strategy.md)

Baseline `origin/dev@0ee3d45`. Keep the original worktree and Claude's integration branches separate. Every row below uses a focused `feature/v2-…` branch and PR into `dev`. Fetch dev before starting. Record actual PR, dependency, before and after, checks and remaining issues here at handoff. A branch with a parent in review must identify the parent commit and provide a child-only comparison. After a squash merge reconcile the dependent branch against updated dev and review the resulting diff. No automatic merges. Promotions remain `dev → qa → staging → main`.

## Work queue

| Phase and branch suffix | Status / PR | Depends on and exit criteria |
|---|---|---|
| Security prerequisite | [#220](https://github.com/calebngakinono/Squad6-2.0/pull/220) · CI passed, awaiting integration | `fix/dependency-security-advisories` from dev. Update and retest both redesign branches after review and merge |
| 1 · design-system | Audit blocked · [#218](https://github.com/calebngakinono/Squad6-2.0/pull/218) | D approval. Tokens, prints, controls, preview, inventory and version prep |
| 2 · home | Audit blocked · [Visual review](v2-review/README.md) · [Draft #219](https://github.com/calebngakinono/Squad6-2.0/pull/219) | Depends on #218 at `8784bf0`. Await Caleb’s Home review before applying the patterns elsewhere |
| 3 · navigation | Decision open | Home review, two rendered alternatives, tab persistence, keyboard, deep links, android back, settings and Nutrition access |
| 4 · authentication | Queued | Reviewed shell, preserve authentication, recovery and verification |
| 4 · onboarding | Queued | Auth, server flow and saved progress, all optional paths |
| 5 · training-program | Queued | Reviewed Home, existing generator and preferences, no recurring category picker |
| 5 · active-workout | Queued | Plan, persistence, timers, interrupted sessions, import, verification |
| 6 · squad | Queued | Reviewed navigation and member visibility, recruitment, commitments and invitations |
| 6 · competition | Queued | Server periods, place, scopes, ranks and history, challenges and events |
| 6 · achievements | Queued | Real award IDs, featured badge, trophies, reveals, recap and export |
| 7 · social | Queued | Squad, posting permissions, activity, comments, messaging, moderation and sharing |
| 7 · nutrition | Queued | Optional entitlements, implemented scanning, pricing and restoration only |
| 8 · profile | Queued | Training history, lifetime numbers, real badge and privacy controls |
| 8 · settings | Queued | Account, safety, permission, wearable, place and preference flows |
| 9 · motion | Queued | Interaction QA, reduced motion, battery and frame times before seasonal effects |
| 9 · visual-qa | Queued | Each feature reviewed. Audit remaining legacy presentation, states and full journeys |
| 10 · marketing | Queued | Actual approved mobile screenshots, store destinations, product and claims review |

## Inventory at baseline

47 routed screens, six layouts and one native intent handler under `apps/mobile/src/app`. Entries below are relative file stems. Every path starts pending unless its feature row records an implementation. Each feature also owns its inline states, not just the top-level route. Repeat `git ls-files 'apps/mobile/src/app/*.tsx' 'apps/mobile/src/features/*.tsx'` against updated dev before each PR.

| Area | Route files | In-screen inventory and audit |
|---|---|---|
| Navigation | `_layout`, `(tabs)/_layout`, `(tabs)/{squad,standings,nutrition,social}/_layout`, `+native-intent` | Auth gates, splash, protected stack, modal presentations, system bars, tab badge, invite persistence, notification destinations and back behavior. Existing native tabs can cover the bottom of long content |
| Home | `(tabs)/index` | Daily title and workout repeat. The generic daily line, long exercise preview and duplicate totals delay the main action and bury the team. Preserve one-tap program start, edit, device imports, history, requests, profile, goal, competition and refresh |
| Access | `sign-in`, `reset-password` | AuthForm, welcome, sign in, sign up, external providers, verification, recovery, password validation, ChangePassword and session errors |
| Onboarding | `onboarding` | Server-defined steps, welcome, statement, gap, how it works, plan, account, profile, choices, weekly commitment, goals, location, wearables, permissions, preferences, consent, squad intent, optional Nutrition and finish. Preserve conditional skips and resume. Do not add unsupported steps |
| Program | `strength`, `strength-plan`, `exercise-picker`, `exercise`, `reorder` | ReadyView, SetupFlow, gym/bodyweight, goals, level, schedule, equipment, regeneration, plan, custom sessions, swaps, library search, media and history chart. Keep method choice in setup |
| Workout | `workout`, `import-workout`, `past-workout/[id]` | StrengthSession, GymDock, number field, exercise/set edits, previous sets, demo, media, timers, pause, exit confirmation, verification, detected imports, result, records, score explanation, workout sharing and recovery. Prioritize thumb reach and persistence |
| Squad | `(tabs)/squad/index`, `squad-page/[id]`, `create-squad`, `join`, `squad-commitments` | Activity, members, captain requests, empty seats, recruitment, discovery, invitation, management, photos, rules, matching where supported, commitments, leave/remove confirmation, challenges, medal ladder and history. Existing progress strips and lanes compete |
| Competition | `(tabs)/standings/index`, `hall-of-fame` | Person and squad boards, my squad, city, country, four period filters, archive, podium, nearby ranks, unranked, more rows, history, grace and final status. Separate monthly and seasonal metrics |
| Recognition | `achievement/[id]`, `recap` | Cabinet and featured badge on profile, locked, earned and progress details, official monthly awards, seasonal trophies, championships, personal and team recaps, share and invite. No sponsor assumption |
| Social | `(tabs)/social/index`, `social-new`, `social-post/[id]`, `media-viewer`, `chat`, `messages/index`, `messages/[id]`, `follow-list`, `athlete/[id]` | Feed list, compose, workout post, photo/video states, reactions, comments, follow, profile stats, conversations, replies, report, delete, unread, blocked, permission loss, export and keyboard states. Preserve ownership rules |
| Nutrition | `(tabs)/nutrition/index`, `nutrition-setup`, `nutrition-goals`, `nutrition-week`, `weight`, `log-food`, `meal`, `quick-add`, `barcode`, `describe-meal`, `read-label` | Access, optional upgrade, management/restore when available, meal history, search, units, ruler, goals, macro and calorie summaries, daily and weekly insights, editing, camera, denied access, scan errors and estimates. Replace emoji and excess rings during this phase |
| Profile and settings | `profile`, `settings`, `notification-settings`, `blocked-people`, `training-places`, `training-place` | Edit, photos, stats, lifetime points, records, workouts, achievements, notification toggles, device access, privacy, units, appearance, competition city, gym registration, support, password, sign out and destructive deletion. Keep precise gym information private |
| Web | `apps/web/src/app/route.ts`, `src/home/page.ts`, `(docs)/{privacy,support,terms}/page`, `(admin)/admin/page` and group layouts | Marketing, navigation, pricing, links, footer and shared documentation chrome. Preserve legal text, admin controls and APIs. Internal admin is inventoried separately from consumer redesign |

**Cross-cutting surfaces** include native sheets, menus and dialogs, search and pickers, permission prompts, keyboard and validation, push banners and in-app toasts, stale/offline/loading/skeleton, empty, failure, success, denied and destructive states. Inspect each with light and dark preferences, no photo, large text, long names and no history. Functional gaps stay with the implementation owner. The root stack still mentions `guide-moves` without a corresponding route. Verify with the route owner before changing it.

## Navigation decision

Keep Home / Squad / Standings / Nutrition / Social in production. It preserves one-tap Nutrition and familiar links. The plan is reached through Home. Home / Squad / Workout / Compete / Social would put training one tap away everywhere, with competition under Compete. A clearly labeled Nutrition shortcut in the Home masthead and a profile entry would cost another tap from other tabs and need discoverability testing. Both allow avatar → profile → settings. The second layout is unapproved. [Rendered D comparison](v2-review/navigation-study.png) is a design study. Do not rename routes for a label change.

## Evidence and handoff

- [Baseline iOS Home](v2-review/before.png) is the existing S6 Dev render from the approved exploration. Home source is unchanged at the integration baseline. All visual samples use isolated development records. No live account evidence is implied.
- [Gallery](v2-review/system.png) · [Trophies, ranks and workout](v2-review/controls.png) · [Sheet](v2-review/sheet.png). Responsive QA uses React Native Web with platform adapters for symbols, insets and motion. Checked 360×800, 375×812, 390×844, 393×852, 430×932, 412×915 and 360 at simulated 1.5×. Checked season switch, open/close and width. Retested title scrims and collisions between initials and status labels. The existing 40 pt exercise icon has 8 pt native hit slop.
- Local CI for system — lint, typecheck, 697 unit tests passed, 27 skipped, Next build and 22 web E2E passed. Mobile E2E, hardware performance, VoiceOver and TalkBack remain separate checks.
- Open product dependencies include shared live/rest status, Android Health Connect on device, store products and RevenueCat, deployed recognition credentials for Nutrition, production scoring sign-off and authorized sponsor terms. Follow the functional ledger. Never infer a teammate's health or activity from missing data.

### Home handoff · 22 December 2026

- [Before and after, state gallery, launch instructions and known limits](v2-review/README.md). [Home changes only](https://github.com/calebngakinono/Squad6-2.0/compare/feature/v2-design-system...feature/v2-home). Both PRs target dev. Parent changes appear in the dependent diff until integrated. Reconcile and retest first if the parent lands by squash.
- Replaced the existing route presentation. Kept saved invite priority, profile, history, settings, personalized planning and edits, session recovery, imported activity, join requests, refresh, city standings and the five current tabs. The shared period and leaderboard readers control season and gap. Quiet portraits never infer rest. A failed read cannot turn a missing team into open seats.
- Lint, typecheck, tests (715 passed, 27 skipped), Next build and all 22 browser E2E passed locally. Metro bundled the isolated iOS Home. Expo exported the iOS and Android app JavaScript locally. Both bundles contain the workout actions. Neither had preview modules, sample names or the demo portrait paths in the inspection. The asset map contains all four seasonal prints and no demo portraits. These exports do not certify a native build. Responsive checks passed with 21 fixture scenarios, the six sizes and additional large-text configurations. The visual review is based on rendered React Native Web. The native test driver timed out and simulator migration failed. Native sign-off is pending.
- **Integration blocker** · App checks for [#218](https://github.com/calebngakinono/Squad6-2.0/actions/runs/51092987259/job/157767629166) and [#219](https://github.com/calebngakinono/Squad6-2.0/actions/runs/51150872550/job/157970707303) stopped at `pnpm audit --audit-level=high` on the unmodified dev dependency graph. The log identifies `plist` through Expo tooling and `parse5` through jsdom. Review these in a separate tooling change with Claude, then rerun the audit and required checks. No dependency exceptions, lockfile changes or branch bypass. CodeQL, database checks and the promotion guard passed on both implementation commits.
- Next decision belongs to Caleb. Review the normal training day, scrolled competition section and alternate navigation study. Keep pending routes in the queue and gate rollout on review.

### Dependency and native review · 23 December 2026

- **Pause further redesign PRs.** CI → App checks → Dependency audit failed on both published heads, #218 `8784bf0` and #219 `c9927f5`. GitHub recorded two high findings (`plist` and `parse5`). Repeating the same audit against both and `dev@0ee3d45` with identical lockfiles found four high and ten moderate on all three, including two newer high findings in `domutils`. See [#220](https://github.com/calebngakinono/Squad6-2.0/pull/220) for paths, scoped overrides and compatibility evidence. The candidate `9141072` has zero findings across full, production and development audits. [CI passed](https://github.com/calebngakinono/Squad6-2.0/actions/runs/51369013717). No audit exceptions remain.
- **iOS simulator** · The iOS 27.2 runtime reported data migration failure before installation. Once SpringBoard recovered, the existing S6 Dev build ran with single-worker Metro. [Native Home and app captures](v2-review/README.md) show the plan and sample workout state, six portraits, standings and tab clearance. The real app entry reached sign-in without submitting credentials. [Design system follow-up](https://github.com/calebngakinono/Squad6-2.0/pull/218) is local commit `336755c` on the parent branch, pending push. It fixes isolated gallery routing and keeps each focused field clear of the pinned iOS footer. Maestro exercised the four prints, sheet, navigation and Email → Password. No physical device or signed-in workout was tested.
- **Verification boundary** · The combined local Home copy with the security resolution and the field fix passed mobile typecheck and 558 mobile tests (26 skipped). Native project generation and both Hermes exports succeeded. The asset map contains all four prints, eight brand font files, Material Symbols and no sample portraits. Android still needs a native build and device run. The Mac lacks Android Studio, SDK, ADB, emulator and a test handset. No clean iOS recompilation. Repeat on hardware with larger type, accessibility tools, and authenticated data.
- **Existing warnings** · Expo Doctor passed 19/20. The online SDK check recommends the same 16 upgrades before and after the security fix. Expo Router warns about `plan-workout`, `plan-preview` and `guide-moves`. The strength modules `templates.ts` and `ladder.ts` import one another. These originate on dev. Coordinate with the implementation owner before changing routes, training code or the SDK.
- **Integration sequence** · Wait for authorized integration of #220. Fetch dev and update #218 with the local corrections. Rerun required checks. Reconcile #219 with the approved parent, keeping its review scoped to Home. Rerun CI and native checks on the actual heads. Preserve the draft until Home review. No automatic merges or further redesign PRs while these checks are unresolved.

## Version and exit gate

Expo version in `apps/mobile/app.json` prepared from 1.0.0 to 2.0.0. Private workspace versions stay independent. Keep `app.config.ts` variant identifiers, EAS remote build numbers and auto-increment profiles. No tag, EAS build, upload, deployment or release. Draft release notes should describe only accepted changes. Verify the resolved store versions and privacy and licensing disclosures before any promotion.

For each PR record before and after renders, full checks, remaining gaps, data provenance, device matrix and accessibility tests. Before recommending release reconcile the inventory against dev, remove obsolete visual code, review production-data states, cold start, memory, deep links, push, keyboards and native safe areas. Rerun critical account → plan → workout → points → squad → recap journeys, optional purchases and restoration in sandbox, native regression and CI. Confirm no scoring, data, auth or entitlement changes. Require human approval for every merge and release.
