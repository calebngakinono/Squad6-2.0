# Squad Six v2.0.0 • production redesign

Approved direction **D · The Hybrid**. Start here after handoff. This ledger tracks presentation separately from the [functional roadmap](v2-roadmap.md). [Design system, component inventory and gallery](../apps/mobile/DESIGN.md) · [workflow](workflow.md) · [deployment](deployment.md) · [accessibility and QA](testing-strategy.md)

Original baseline `origin/dev@0ee3d45`. Both redesign branches include the security update from `origin/dev@b6a395d`. Keep the original worktree and Claude's integration branches separate. Every row below uses a focused `feature/v2-…` branch and PR into `dev`. Fetch dev before starting. Record actual PR, dependency, before and after, checks and remaining issues here at handoff. A branch with a parent in review must identify the parent commit and provide a child-only comparison. After a squash merge reconcile the dependent branch against updated dev and review the resulting diff. No automatic merges. Promotions remain `dev → qa → staging → main`.

## Work queue

Numbered like Caleb's brief of 24 December 2026.

| Phase and branch suffix | Status / PR | Depends on and exit criteria |
|---|---|---|
| Security prerequisite | [#220](https://github.com/calebngakinono/Squad6-2.0/pull/220) · Merged into dev | `fix/dependency-security-advisories` landed in `b6a395d`. Both branches now resolve the same locked dependencies |
| Artwork · asset-system | [PR](https://github.com/calebngakinono/Squad6-2.0/pulls?q=head%3Afeature%2Fv2-asset-system) · [Review](v2-review/artwork.md) · [Signs and medals](v2-review/signs.md) · [Manifest](asset-manifest.md) | `feature/v2-asset-system` from `98a2803`. Style, sources, prints for all achievements and titles, gallery. `feature/v2-icons` ([#241](https://github.com/calebngakinono/Squad6-2.0/pull/241)) adds the signs and medals, `feature/v2-emblems` ([#242](https://github.com/calebngakinono/Squad6-2.0/pull/242)) the squad emblems, `feature/v2-empty-states` ([#243](https://github.com/calebngakinono/Squad6-2.0/pull/243)) the empty pages and the loader. Every later phase draws what it needs and adds it to the manifest |
| 1 · design-system | Merged `bf33132` · [CI passed](https://github.com/calebngakinono/Squad6-2.0/actions/runs/51385801685) · [#218](https://github.com/calebngakinono/Squad6-2.0/pull/218) | D approval. Tokens, prints, controls, preview, inventory and version prep |
| 2 · home | Merged `31c52d1` · [Checks](https://github.com/calebngakinono/Squad6-2.0/pull/219/checks) · [Visual review](v2-review/README.md) · [#219](https://github.com/calebngakinono/Squad6-2.0/pull/219) | Includes #218. Native hardware, Android and authorized account checks remain open |
| 3 · navigation | Merged `98a2803` · [#226](https://github.com/calebngakinono/Squad6-2.0/pull/226) · [Review](v2-review/navigation.md) | Tab bar, icons, badge and clearance. Current destinations kept. **Open: which five tabs (Caleb)** |
| 3 · navigation-links | [PR](https://github.com/calebngakinono/Squad6-2.0/pulls?q=head%3Afeature%2Fv2-navigation-links) · [Review](v2-review/navigation.md#links-back-and-header-buttons) | `feature/v2-navigation-links` from `98a2803`. Links, back, notifications, invites and header buttons. Android back, keyboard and assistive technology still need devices |
| 4 · authentication | [PR](https://github.com/calebngakinono/Squad6-2.0/pulls?q=head%3Afeature%2Fv2-authentication) · [Review](v2-review/authentication.md) | `feature/v2-authentication`, built on navigation-links. Sign in, email, creating an account, confirming the address, reset and Change password. Real Apple and Google accounts, Android and assistive technology still to test |
| 4 · onboarding | [PR](https://github.com/calebngakinono/Squad6-2.0/pulls?q=head%3Afeature%2Fv2-onboarding) · [Review](v2-review/onboarding.md) | `feature/v2-onboarding`, built on authentication. All 23 steps, their branches, resume, loading and failed states. Questions, order and saved answers unchanged. A release build, Android and assistive technology still to test |
| 5 · training-setup | [PR](https://github.com/calebngakinono/Squad6-2.0/pulls?q=head%3Afeature%2Fv2-training-setup) · [Review](v2-review/training-setup.md) | `feature/v2-training-setup`, built on onboarding. "Start your journey", choosing the method, the questions, the finished program and changing it. Generator, answers and saved data unchanged. Android and assistive technology still to test |
| 5 · training-program | [PR](https://github.com/calebngakinono/Squad6-2.0/pulls?q=head%3Afeature%2Fv2-training-program) · [Review](v2-review/training-program.md) | `feature/v2-training-program`, built on training-setup and sheet-headers. The session that is next, the week around it, and every exercise opened and changed in place. Generator and saved data unchanged. Android and assistive technology still to test |
| 5 · exercises | [#238](https://github.com/calebngakinono/Squad6-2.0/pull/238) · [Review](v2-review/exercises.md) | `feature/v2-exercises`, built on training-program. How to do an exercise, its numbers, the ladder, the picker, the library and reordering. Catalog, credits and saved data unchanged; one clip moved to the exercise it shows. Android and assistive technology still to test |
| 5 · training-history | [#239](https://github.com/calebngakinono/Squad6-2.0/pull/239) · [Review](v2-review/training-history.md) | `feature/v2-training-history`, built on exercises. Every workout by month and season, records, and one past workout. Points stay the server's, no database change. Android and assistive technology remain untested |
| 6 · active-workout, live | [#244](https://github.com/calebngakinono/Squad6-2.0/pull/244) · [Review](v2-review/live-workout.md) | `feature/v2-active-workout`, built on training-history and empty-states. The gym workout while it is being done, and its own artwork. How it is saved, what is sent and what counts are unchanged. Android and assistive technology still to test |
| 6 · active-workout, finish | [#245](https://github.com/calebngakinono/Squad6-2.0/pull/245) · [Review](v2-review/workout-finish.md) | `feature/v2-workout-finish`, built on active-workout. The page after a workout: points, new prints, the week, the squad, what was done and measured. Points stay the server's, no database change. Android, assistive technology and a real Apple Health match still to test |
| 6 · workout-share | [#246](https://github.com/calebngakinono/Squad6-2.0/pull/246) · [Review](v2-review/workout-share.md) | `feature/v2-workout-share`, built on workout-finish. A workout as a picture for other apps, in a post and in the composer. The page to share from replaces the old sheet, which could leave the app under an empty layer. The new photo permission text needs a new build. Android, assistive technology and physical devices still to test |
| 6 · import-workout | [#247](https://github.com/calebngakinono/Squad6-2.0/pull/247) · [Review](v2-review/import-workout.md) | `feature/v2-import-workout`, built on workout-share. A workout from another app is asked about and ends on the same page as every other one, in its season's landscape. What is imported and what it earns is unchanged. A real watch, Android and assistive technology still to test |
| 6 · workout-bar | [#248](https://github.com/calebngakinono/Squad6-2.0/pull/248) · [Review](v2-review/workout-bar.md) | `feature/v2-workout-bar`, built on import-workout. The way back to a running workout from every tab, and the end of Phase 6. Also a point for keeping the current tabs. An iPhone before iOS 26, Android and assistive technology still to test |
| 7 · squad, overview | [#249](https://github.com/calebngakinono/Squad6-2.0/pull/249) · [Review](v2-review/squad.md) | `feature/v2-squad`, built on workout-bar. The Squad tab around its six people, with their lanterns, and one header for all pages that open with a picture. No database change. Android and assistive technology still to test |
| 7 · squad, settings and commitments | [PR](https://github.com/calebngakinono/Squad6-2.0/pulls?q=head%3Afeature%2Fv2-squad-settings) · [Review](v2-review/squad-settings.md) | `feature/v2-squad-settings`, built on #249. Squad settings without cards, a page to read and agree on, the plan over the squad's week, and what leaving really means. No database change. Android and assistive technology still to test |
| 7 · squad, invitations | Next | Inviting, joining, starting a squad and its public page. Matching needs a product decision and a migration |
| 8 · competition | Queued | Server periods, place, scopes, ranks and history, challenges and events |
| 9 · achievements | Queued | Real award IDs, featured badge, trophies, reveals, recap and export |
| 10 · social | Queued | Squad, posting permissions, activity, comments, messaging, moderation and sharing |
| 11 · nutrition | Queued | Optional entitlements, implemented scanning, pricing and restoration only |
| 12 · profile | Queued | Training history, lifetime numbers, real badge and privacy controls |
| 12 · settings | Queued | Account, safety, permission, wearable, place and preference flows |
| 13 · motion | Queued | Interaction QA, reduced motion, battery and frame times before seasonal effects |
| 14 · visual-qa | Queued | Each feature reviewed. Audit remaining legacy presentation, states and full journeys |
| 15 · marketing | Queued | Actual approved mobile screenshots, store destinations, product and claims review |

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
| Squad | `(tabs)/squad/index`, `squad-settings`, `squad-commitments`, `edit-commitments`, `squad-page/[id]`, `create-squad`, `join` | Activity, members, captain requests, empty seats, recruitment, discovery, invitation, management, photos, rules, matching where supported, commitments, leave/remove confirmation, challenges, medal ladder and history. Existing progress strips and lanes compete |
| Competition | `(tabs)/standings/index`, `hall-of-fame` | Person and squad boards, my squad, city, country, four period filters, archive, podium, nearby ranks, unranked, more rows, history, grace and final status. Separate monthly and seasonal metrics |
| Recognition | `achievement/[id]`, `recap` | Cabinet and featured badge on profile, locked, earned and progress details, official monthly awards, seasonal trophies, championships, personal and team recaps, share and invite. No sponsor assumption |
| Social | `(tabs)/social/index`, `social-new`, `social-post/[id]`, `media-viewer`, `chat`, `messages/index`, `messages/[id]`, `follow-list`, `athlete/[id]` | Feed list, compose, workout post, photo/video states, reactions, comments, follow, profile stats, conversations, replies, report, delete, unread, blocked, permission loss, export and keyboard states. Preserve ownership rules |
| Nutrition | `(tabs)/nutrition/index`, `nutrition-setup`, `nutrition-goals`, `nutrition-week`, `weight`, `log-food`, `meal`, `quick-add`, `barcode`, `describe-meal`, `read-label` | Access, optional upgrade, management/restore when available, meal history, search, units, ruler, goals, macro and calorie summaries, daily and weekly insights, editing, camera, denied access, scan errors and estimates. Replace emoji and excess rings during this phase |
| Profile and settings | `profile`, `settings`, `notification-settings`, `blocked-people`, `training-places`, `training-place` | Edit, photos, stats, lifetime points, records, workouts, achievements, notification toggles, device access, privacy, units, appearance, competition city, gym registration, support, password, sign out and destructive deletion. Keep precise gym information private |
| Web | `apps/web/src/app/route.ts`, `src/home/page.ts`, `(docs)/{privacy,support,terms}/page`, `(admin)/admin/page` and group layouts | Marketing, navigation, pricing, links, footer and shared documentation chrome. Preserve legal text, admin controls and APIs. Internal admin is inventoried separately from consumer redesign |

**Cross-cutting surfaces** include native sheets, menus and dialogs, search and pickers, permission prompts, keyboard and validation, push banners and in-app toasts, stale/offline/loading/skeleton, empty, failure, success, denied and destructive states. Inspect each with light and dark preferences, no photo, large text, long names and no history. Functional gaps stay with the implementation owner. Phase 3 removes three obsolete stack declarations. All existing route files remain.

## Navigation decision

**Open, Caleb to decide.** [Phase 3 native comparison, recommendation and verification](v2-review/navigation.md). Until then production keeps Home / Squad / Standings / Nutrition / Social. It preserves one-tap Nutrition and familiar links. The plan is reached through Home. Home / Squad / Workout / Compete / Social would put training one tap away everywhere, with competition under Compete. A clearly labeled Nutrition shortcut in the Home masthead and a profile entry would cost another tap from other tabs and need discoverability testing. Both allow avatar → profile → settings. The second layout is unapproved. [Rendered D comparison](v2-review/navigation-study.png) is a design study. Do not rename routes for a label change.

## Evidence and handoff

- [Baseline iOS Home](v2-review/before.png) is the existing S6 Dev render from the approved exploration. Home source is unchanged at the integration baseline. All visual samples use isolated development records. No live account evidence is implied.
- [Gallery](v2-review/system.png) · [Trophies, ranks and workout](v2-review/controls.png) · [Sheet](v2-review/sheet.png). Responsive QA uses React Native Web with platform adapters for symbols, insets and motion. Checked 360×800, 375×812, 390×844, 393×852, 430×932, 412×915 and 360 at simulated 1.5×. Checked season switch, open/close and width. Retested title scrims and collisions between initials and status labels. The existing 40 pt exercise icon has 8 pt native hit slop.
- Local CI for system — lint, typecheck, 697 unit tests passed, 27 skipped, Next build and 22 web E2E passed. Mobile E2E, hardware performance, VoiceOver and TalkBack remain separate checks.
- Open product dependencies include shared live/rest status, Android Health Connect on device, store products and RevenueCat, deployed recognition credentials for Nutrition, production scoring sign-off and authorized sponsor terms. Follow the functional ledger. Never infer a teammate's health or activity from missing data.

### Home handoff · 22 December 2026

- [Before and after, state gallery, launch instructions and known limits](v2-review/README.md). [Home changes only](https://github.com/calebngakinono/Squad6-2.0/compare/feature/v2-design-system...feature/v2-home). Both PRs target dev. Parent changes appear in the dependent diff until integrated. Reconcile and retest first if the parent lands by squash.
- Replaced the existing route presentation. Kept saved invite priority, profile, history, settings, personalized planning and edits, session recovery, imported activity, join requests, refresh, city standings and the five current tabs. The shared period and leaderboard readers control season and gap. Quiet portraits never infer rest. A failed read cannot turn a missing team into open seats.
- Lint, typecheck, tests (715 passed, 27 skipped), Next build and all 22 browser E2E passed locally. Metro bundled the isolated iOS Home. Expo exported the iOS and Android app JavaScript locally. Both bundles contain the workout actions. Neither had preview modules, sample names or the demo portrait paths in the inspection. The asset map contains all four seasonal prints and no demo portraits. These exports do not certify a native build. Responsive checks passed with 21 fixture scenarios, the six sizes and additional large-text configurations. The visual review is based on rendered React Native Web. The native test driver timed out and simulator migration failed. Native sign-off is pending.
- **Original audit failure** · App checks for [#218](https://github.com/calebngakinono/Squad6-2.0/actions/runs/51092987259/job/157767629166) and [#219](https://github.com/calebngakinono/Squad6-2.0/actions/runs/51150872550/job/157970707303) stopped at `pnpm audit --audit-level=high` on the unmodified dev dependency graph. The log identifies `plist` through Expo tooling and `parse5` through jsdom. The separate fix landed in #220. No dependency exceptions, lockfile changes or branch bypass. CodeQL, database checks and the promotion guard passed on both implementation commits.
- Next decision belongs to Caleb. Review the normal training day, scrolled competition section and alternate navigation study. Keep pending routes in the queue and gate rollout on review.

### Dependency and native review · 23 December 2026

- **Audit history** · CI → App checks → Dependency audit failed on both original heads, #218 `8784bf0` and #219 `c9927f5`. GitHub recorded two high findings (`plist` and `parse5`). Repeating the same audit against both and `dev@0ee3d45` with identical lockfiles found four high and ten moderate on all three, including two newer high findings in `domutils`. See [#220](https://github.com/calebngakinono/Squad6-2.0/pull/220) for paths, scoped overrides and compatibility evidence. The merged fix `9141072` has zero findings across full, production and development audits. [CI passed](https://github.com/calebngakinono/Squad6-2.0/actions/runs/51369013717). No audit exceptions remain.
- **iOS simulator** · The iOS 27.2 runtime reported data migration failure before installation. Once SpringBoard recovered, the existing S6 Dev build ran with single-worker Metro. [Native Home and app captures](v2-review/README.md) show the plan and sample workout state, six portraits, standings and tab clearance. The real app entry reached sign-in without submitting credentials. [Design system follow-up](https://github.com/calebngakinono/Squad6-2.0/pull/218) includes `336755c` on the parent branch. It fixes isolated gallery routing and keeps each focused field clear of the pinned iOS footer. Maestro exercised the four prints, sheet, navigation and Email → Password. No physical device or signed-in workout was tested.
- **Verification boundary** · The combined local Home copy with the security resolution and the field fix passed mobile typecheck and 558 mobile tests (26 skipped). Native project generation and both Hermes exports succeeded. The asset map contains all four prints, eight brand font files, Material Symbols and no sample portraits. Android still needs a native build and device run. The Mac lacks Android Studio, SDK, ADB, emulator and a test handset. No clean iOS recompilation. Repeat on hardware with larger type, accessibility tools, and authenticated data.
- **Existing warnings** · Expo Doctor passed 19/20. The online SDK check recommends the same 16 upgrades before and after the security fix. Expo Router warns about `plan-workout`, `plan-preview` and `guide-moves`. The strength modules `templates.ts` and `ladder.ts` import one another. These originate on dev. Coordinate with the implementation owner before changing routes, training code or the SDK.
- **Integration update** · #220 merged into dev. #218 incorporated that change at `6111939`. Its new GitHub run passed App checks, Database checks, CodeQL and Promotion guard. #219 inherited that exact parent at `5c6e4df`. The Home and design-system source trees and lockfiles match their respective iOS verification copies. Both frozen installs and high, full, production and development audits passed with zero findings. Both local reruns passed lint, typecheck, build and all 22 browser tests. The system ran 697 passing unit tests and Home ran 715, each with 27 skipped. See [current Home checks](https://github.com/calebngakinono/Squad6-2.0/pull/219/checks).
- **Outcome** · #218 and #219 merged into dev on 23 December. The [Home review](v2-review/README.md) remains the visual reference. The open navigation choice concerns tab placement. Moving a destination requires a decision and separate route verification.

### Navigation follow-up · 24 December 2026

- [Problems, before and after, how it works](v2-review/navigation.md#links-back-and-header-buttons). Found by using the signed-in app on a simulator with local test accounts: Home links that opened the wrong period or section, tabs stacked on tabs, an award notification and old links that ended on Expo's own error page, notifications and invites that left no way back when the app was closed, a second invite that would have sent the first squad's code, and header buttons too faint to read.
- Code opens a tab with `openTab` in `src/lib/tab-link.ts`. Notifications go through `openAddress` and outside links through `+native-intent`. When a screen moves, add its old address to `packages/shared/src/app-address.ts`.
- No change to scoring, data, authentication or the database.
- **Found, not in that PR** · The award notification is sent by the database with the old `/challenges` address. The app now understands it, but installed older builds do not, so the function needs its own migration. Entrance springs in several places (the notification card, `components/enter.tsx`, the podium, setup flows) overshoot and shake because their mass is left at Reanimated 4's default. Both are separate PRs: [#229](https://github.com/calebngakinono/Squad6-2.0/pull/229) and [#230](https://github.com/calebngakinono/Squad6-2.0/pull/230).
- Lint, types, 763 unit tests (27 skipped), web build and 22 browser tests passed locally. `apps/mobile/preview/flows/links.yaml` repeats the link checks on a simulator. No physical device and no Android run.

### Authentication · 25 December 2026

- [Before and after, how it works, checks](v2-review/authentication.md). Sign in is a season print with three equal choices, email has a screen of its own, and every message sits on the field it is about.
- Two faults went with the old screens. A reset whose last step failed lost its message and opened the app as if the new password had been saved. A new person who chose to create an account was greeted with "Welcome back".
- New shared pieces: `ArtScreen`, `TextLink`, `PasswordField`, `CodeField`. `Screen` now lifts its pinned button above the keyboard itself, on every screen that has one.
- The branch contains [#228](https://github.com/calebngakinono/Squad6-2.0/pull/228), because both change the root layout and the same two screens. They can be merged in either order.
- **Found, not in that PR** · Sheets opened over the tabs (log food, quick add, new post, describe meal and others) showed no title and no Cancel, on `dev` as well. Fixed separately in [#232](https://github.com/calebngakinono/Squad6-2.0/pull/232).

### Onboarding · 25 December 2026

- [Before and after, the idea, how it works, checks](v2-review/onboarding.md). One walk through the season's landscape, from the dark foothills to the sun, which is up when the plan is ready.
- New shared pieces: `ChoiceGroup`, `Brand`, and `page` on `Screen`. The answer list also changed in nutrition setup, strength setup, quick add and quiet hours.
- Two silent failures went with it. Apple Health that did not open said nothing, and "Apple Health is connected" also showed after Don't Allow.
- The branch contains [#228](https://github.com/calebngakinono/Squad6-2.0/pull/228), [#230](https://github.com/calebngakinono/Squad6-2.0/pull/230) and [#231](https://github.com/calebngakinono/Squad6-2.0/pull/231), because it changes the account step, the root layout and the strength setup they touch. All open design PRs, #229 and #232 included, were test-merged in three different orders without a conflict.
- **Found, not in that PR** · The Apple Health step names a button that iOS 27 no longer has. Its words live in the database, so they changed separately in [#234](https://github.com/calebngakinono/Squad6-2.0/pull/234).

### Training setup · 25 December 2026

- [Before and after, the idea, how it works, checks](v2-review/training-setup.md). Seven screens instead of ten for the same answers, an athlete who shows what they mean, and a finished program with real days.
- New shared pieces: `Athlete`, `Beside`, `WeekLanes`, `ChoiceGroup across`. `Stage` is now shared by both guided setups.
- Two faults went with the old screens. Changing the goal or the minutes sent people back to session 1, and some sessions were described by exercises they did not have.
- The branch contains [#233](https://github.com/calebngakinono/Squad6-2.0/pull/233) and what it is built on, because it uses the same frame.
- **Found, not in that PR** · List rows sat 8 points from the edge of their card everywhere in the app, fixed separately in [#236](https://github.com/calebngakinono/Squad6-2.0/pull/236). Home called a dumbbells program "Full gym", fixed with the program screen.
- **Open: short sessions (Caleb)** · The minimum number of exercises per level makes most 30-minute sessions longer than 30 minutes. The app now says so. Whether the minutes should win is a program rule ([numbers](v2-review/training-setup.md#what-changed-for-people)).

### Training program · 25 December 2026

- [Before and after, the idea, how it works, checks](v2-review/training-program.md). The program opens on the session that is next, with the athlete lit for it. The other days are a tap away in the week above, and an exercise opens and changes where it is. There is no separate editor for it any more.
- New shared pieces: `SessionView`, `ExerciseRow`, `SetTable`, `ProgramWeek`, `MusclePicture`, `useReveal`, `andList`.
- Three faults went with the old screens. A change made before starting was lost on the way back. A weight typed just before Start or Log set was not used. A discarded first start made the app say "Your first session" to someone with a history.
- The branch contains [#235](https://github.com/calebngakinono/Squad6-2.0/pull/235) and what it is built on, and [#232](https://github.com/calebngakinono/Squad6-2.0/pull/232), because it opens those sheets.
- **For the active workout** · Correcting a set that is already logged saves only when the field is left. Check Finish with the keypad open.

### Exercises · 25 December 2026

- [Before and after, the idea, how it works, checks](v2-review/exercises.md). An exercise opens on the muscles it trains, with the clip over them when there is one. What is similar can be swapped in from there. One picker adds, swaps, picks several and is the library.
- New shared pieces: `ExerciseHero`, `ExerciseLine`, `LadderView`, `MuscleCloseUp`, `setsLine`, `searchExercises` and `librarySections`. `TextField` takes a `leading` icon. `SheetClose` can lie over a picture.
- Faults that went with the old screens: a clip that showed other equipment, a search that missed "push up" and "rdl", an own exercise that looked saved for the program but wasn't, and two weights written as one.
- The branch contains [#237](https://github.com/calebngakinono/Squad6-2.0/pull/237) and what it is built on.
- **Once merged** · Upload the clips again, because one has a new name ([steps](deployment.md#exercise-videos)). Until then the app plays that one from wger.de.

### Training history · 25 December 2026

- [Before and after, the idea, how it works, checks](v2-review/training-history.md). Everything a person has done, by month and season, each season under its own print. The best set of every exercise. A past workout shows what was trained and done before it explains the points.
- New shared pieces: `SeasonScene`, `Facts`, `PictureStatusBar`, `pictureHeader`, `Screen header="picture"`, `WorkoutRow`, `useTrainingLog` and `spoken`. `ExerciseLine` can carry a number and good news.
- A fault that went with the old reading: "heaviest" only knew about the last 45 gym workouts.
- The branch contains [#238](https://github.com/calebngakinono/Squad6-2.0/pull/238) and what it is built on.
- **Later** · The picture people share (`ResultCard`) keeps the earlier look until the workout summary and Social are redone. The finish screen already shows the new outcome and points sections.

### The live workout · 25 December 2026

- [Before and after, the idea, how it works, checks](v2-review/live-workout.md). One exercise on the screen, numbers large enough to read from the floor, and the next thing to do always in the same place. Between sets the workout is a range before sunrise that lights up with every logged set.
- New shared pieces: `Sunrise` and `mountains.ts`, `Dial`, `SetChips`, `hold.ts` for timed sets, `useNow` with a start, and the tone `achievement`. `Screen` now fades what scrolls out behind a pinned button, everywhere.
- Artwork: eight mountains, their ground, hills, stars and clouds, and a dawn for every season. In the gallery a workout can be tried out.
- The branch contains [#239](https://github.com/calebngakinono/Squad6-2.0/pull/239) and [#243](https://github.com/calebngakinono/Squad6-2.0/pull/243) and what they are built on.
- **Later** · The page after the finish, which still has the earlier look. In Phase 14: `SeasonArt`, `SeasonScene`, the onboarding landscape and the podium size a shade in percent, and react-native-svg keeps its first size when the window changes. Phones in portrait never do that, Android with split screen does. `Sky` in `sunrise.tsx` and `Fade` in `screen.tsx` show both ways around it.

### After the workout · 25 December 2026

- Reviews: [the page after it](v2-review/workout-finish.md), [the picture people share](v2-review/workout-share.md), [a workout from another app](v2-review/import-workout.md). Every workout ends on one page, `AfterWorkout`: the sun over what was done, what it earned, and what it did for the week and the squad.
- New shared pieces: `AfterWorkout`, `Dawn`, `SeasonDawn`, `PrintReveal`, `WorkoutPoster`, `PostedWorkout`, `FoundWorkouts`, and `weekStart` and `rulesAt` in the shared package.
- Faults that went with the old screens: an empty layer that could lie over the app after sharing, a question to the whole photo library, points promised to workouts that can't earn any, and advice that can't help.
- The branches build on each other: [#245](https://github.com/calebngakinono/Squad6-2.0/pull/245), [#246](https://github.com/calebngakinono/Squad6-2.0/pull/246), [#247](https://github.com/calebngakinono/Squad6-2.0/pull/247), then [the bar that leads back to a running workout](v2-review/workout-bar.md).
- **Open: workouts close together (Caleb)** · Scoring v1 joins two workouts of the same kind less than two hours apart and keeps only the evidence both have. A logged gym workout next to one from a watch leaves both at 0 points, also when the first had already earned some ([what happens](v2-review/import-workout.md#found-not-in-this-pr-two-workouts-close-together-can-lose-points)). Scoring v2 doesn't do this. Changing v1 needs a migration of its own.
- **Later** · The shared workout in the squad's chat and the season recap picture still have the earlier look (Phase 10).

## Version and exit gate

Expo version in `apps/mobile/app.json` prepared from 1.0.0 to 2.0.0. Private workspace versions stay independent. Keep `app.config.ts` variant identifiers, EAS remote build numbers and auto-increment profiles. No tag, EAS build, upload, deployment or release. Draft release notes should describe only accepted changes. Verify the resolved store versions and privacy and licensing disclosures before any promotion.

For each PR record before and after renders, full checks, remaining gaps, data provenance, device matrix and accessibility tests. Before recommending release reconcile the inventory against dev, remove obsolete visual code, review production-data states, cold start, memory, deep links, push, keyboards and native safe areas. Rerun critical account → plan → workout → points → squad → recap journeys, optional purchases and restoration in sandbox, native regression and CI. Confirm no scoring, data, auth or entitlement changes. Require human approval for every merge and release.
