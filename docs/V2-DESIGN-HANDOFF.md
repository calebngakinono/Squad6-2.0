# Squad Six v2.0.0 design handoff

**Snapshot · 26 December 2026 · Mountain time**

**Resume with Phase 8 · Competition.** Phases are numbered like Caleb's brief of 24 December 2026. Caleb approved **Concept D · The Hybrid** as the visual direction, and on 25 December asked for our own artwork throughout. Phases 1 and 2 and the tab bar of Phase 3 ([#226](https://github.com/calebngakinono/Squad6-2.0/pull/226)) are in `dev`. Everything after that is in review, each part on its own branch: the rest of Phase 3, Phase 4 (signing in and onboarding), Phase 5 (setup, program, exercises, history), the artwork (prints, signs, medals, emblems, empty pages) and Phase 6: the live gym workout, the page after it, the picture people share, a workout added from another app, and the bar that leads back to a running workout from every tab. Phase 7 is in review as a whole, too: the Squad tab, its settings and commitments, invitations, notifications about requests, and the page everybody else sees. The table below has every branch, and the [ledger](v2-design-roadmap.md) every review page. The final tab arrangement is still Caleb's to choose and blocks nothing. No release, tag, deployment or merge is authorized by this handoff.

Read [CLAUDE.md](../CLAUDE.md), [mobile instructions](../apps/mobile/AGENTS.md), [web instructions](../apps/web/AGENTS.md), [workflow](workflow.md), [functional roadmap](v2-roadmap.md), [design ledger](v2-design-roadmap.md) and [design system](../apps/mobile/DESIGN.md). The **functional** roadmap tracks product delivery. This document tracks **presentation**. The ledger's work queue has the current status of every phase. The tables below record the state at the original transfer.

## Integration and CI

All PRs below target `dev`. Head and integration commits are distinct. `origin/dev` is at `98a2803` with #226 and #227 merged. Fetch again at takeover. At the original transfer it was [`e525644`](https://github.com/calebngakinono/Squad6-2.0/commit/e525644). [CI on that integration commit passed](https://github.com/calebngakinono/Squad6-2.0/actions/runs/51424099221). Intermediate push runs at `23bc734`, `26e151b` and `6f8c89b` were cancelled. Their PR checks passed.

| Work | Branch and head | PR and result |
|---|---|---|
| Original A–C and approved D | `feature/home-redesign-exploration` · `d02f5b4` then `156f640` | Local only, no upstream or PR. Keep separate from the app |
| Audit prerequisite | `fix/dependency-security-advisories` · `9141072` | [#220](https://github.com/calebngakinono/Squad6-2.0/pull/220/checks) · 5/5 passed, merged `b6a395d` |
| 1 · System, seasonal identity and version prep | `feature/v2-design-system` · `6111939` | [#218](https://github.com/calebngakinono/Squad6-2.0/pull/218/checks) · 5/5 passed, merged `bf33132` |
| 2 · Home | `feature/v2-home` · `7dac6ec` | [#219](https://github.com/calebngakinono/Squad6-2.0/pull/219/checks) · 5/5 passed, merged `31c52d1` |
| 3 · Native navigation | `feature/v2-navigation` · `25ec700` | [#226](https://github.com/calebngakinono/Squad6-2.0/pull/226/checks) · 5/5 passed, merged `98a2803` |
| 3 · Links, back and header buttons | `feature/v2-navigation-links` from `98a2803` | [Find the PR and its live checks](https://github.com/calebngakinono/Squad6-2.0/pulls?q=head%3Afeature%2Fv2-navigation-links) |
| 3 · Award notification address | `feature/award-notification-link` from `98a2803` | [#229](https://github.com/calebngakinono/Squad6-2.0/pull/229) · database migration only |
| 13 · Entrance motion | `feature/entrance-motion` from `98a2803` | [#230](https://github.com/calebngakinono/Squad6-2.0/pull/230) |
| 4 · Authentication | `feature/v2-authentication`, contains #228 | [Find the PR and its live checks](https://github.com/calebngakinono/Squad6-2.0/pulls?q=head%3Afeature%2Fv2-authentication) |
| 4 · Onboarding | `feature/v2-onboarding`, contains #228, #230 and #231 | [Find the PR and its live checks](https://github.com/calebngakinono/Squad6-2.0/pulls?q=head%3Afeature%2Fv2-onboarding) |
| 13 · Sheet headers | `feature/sheet-headers` from `98a2803` | [#232](https://github.com/calebngakinono/Squad6-2.0/pull/232) |
| 4 · Apple Health wording | `feature/onboarding-health-copy` from `98a2803`, database only | [#234](https://github.com/calebngakinono/Squad6-2.0/pull/234) |
| 5 · Training setup | `feature/v2-training-setup`, contains #233 and its bases | [#235](https://github.com/calebngakinono/Squad6-2.0/pull/235) |
| 13 · List row spacing | `feature/list-row-spacing` from `98a2803` | [#236](https://github.com/calebngakinono/Squad6-2.0/pull/236) |
| 5 · Training program | `feature/v2-training-program`, contains #235 and #232 | [#237](https://github.com/calebngakinono/Squad6-2.0/pull/237) |
| 5 · Exercises | `feature/v2-exercises`, contains #237 | [#238](https://github.com/calebngakinono/Squad6-2.0/pull/238) |
| 5 · Training history | `feature/v2-training-history`, contains #238 | [#239](https://github.com/calebngakinono/Squad6-2.0/pull/239) |
| Artwork · Asset system | `feature/v2-asset-system` from `98a2803` | [#240](https://github.com/calebngakinono/Squad6-2.0/pull/240) |
| Artwork · Signs and medals | `feature/v2-icons`, contains #240 | [#241](https://github.com/calebngakinono/Squad6-2.0/pull/241) |
| Artwork · Squad emblems | `feature/v2-emblems`, contains #241 | [#242](https://github.com/calebngakinono/Squad6-2.0/pull/242) |
| Artwork · Empty pages and the loader | `feature/v2-empty-states`, contains #242 | [#243](https://github.com/calebngakinono/Squad6-2.0/pull/243) |
| 6 · The live workout | `feature/v2-active-workout`, contains #239 and #243 | [#244](https://github.com/calebngakinono/Squad6-2.0/pull/244) |
| 6 · After the workout | `feature/v2-workout-finish`, contains #244 | [#245](https://github.com/calebngakinono/Squad6-2.0/pull/245) |
| 6 · The picture people share | `feature/v2-workout-share`, contains #245 | [#246](https://github.com/calebngakinono/Squad6-2.0/pull/246) |
| 6 · A workout from another app | `feature/v2-import-workout`, contains #246 | [#247](https://github.com/calebngakinono/Squad6-2.0/pull/247) |
| 6 · Back to a running workout | `feature/v2-workout-bar`, contains #247 | [#248](https://github.com/calebngakinono/Squad6-2.0/pull/248) |
| 7 · The squad's page | `feature/v2-squad`, contains #248 | [#249](https://github.com/calebngakinono/Squad6-2.0/pull/249) |
| 7 · Squad settings and commitments | `feature/v2-squad-settings`, contains #249 | [#250](https://github.com/calebngakinono/Squad6-2.0/pull/250) |
| 7 · Inviting, joining and starting a squad | `feature/v2-squad-invitations`, contains #250 | [#251](https://github.com/calebngakinono/Squad6-2.0/pull/251) |
| 7 · Requests to join, by notification | `feature/join-request-notifications` from `98a2803`, database and one switch | [#252](https://github.com/calebngakinono/Squad6-2.0/pull/252) |
| 7 · A squad's public page, and the trophy shelf | `feature/v2-squad-page`, contains #251 | [Find the PR and its live checks](https://github.com/calebngakinono/Squad6-2.0/pulls?q=head%3Afeature%2Fv2-squad-page) |
| Transfer notes only | `feature/v2-design-handoff` | [#227](https://github.com/calebngakinono/Squad6-2.0/pull/227) · merged `d77852f` |

**No outstanding failed checks on the redesign PRs at transfer.** Five GitHub entries cover App checks, Database checks, Promotion guard and two CodeQL results. The original CI failure on #218 and #219 was App checks → Dependency audit → `pnpm audit --audit-level=high`. The unchanged dev graph also contained transitive `plist` via Expo tooling and `parse5` via jsdom. The later like-for-like audit found additional advisories, including `domutils`. [#220 has the remediation details](https://github.com/calebngakinono/Squad6-2.0/pull/220). Both feature branches incorporated it. Full, high, production and development audits reported zero on #226. Recheck fresh findings before further PRs. Preserve the lockfile, thresholds and CI.

The product baseline was [#217](https://github.com/calebngakinono/Squad6-2.0/pull/217) (`feature/v2-integration`, `0ee3d45`). Subsequent merged work includes [#221](https://github.com/calebngakinono/Squad6-2.0/pull/221) `feature/scoring-one-history`, [#222](https://github.com/calebngakinono/Squad6-2.0/pull/222) `feature/scoring-reference`, [#223](https://github.com/calebngakinono/Squad6-2.0/pull/223) `feature/competition-switches`, [#224](https://github.com/calebngakinono/Squad6-2.0/pull/224) `feature/scoring-v2-docs` and [#225](https://github.com/calebngakinono/Squad6-2.0/pull/225) `feature/import-integrity`. Coordinate with Claude Code on these contracts. Scoring v2 implementation approval does not activate production scoring.

## Worktrees and preservation

On the original Mac the main checkout is `~/Squad6-2.0`. It is on `dev` with an untracked `.pnpm-store/`. Leave that cache and branch alone. No tracked changes were present. Under `.claude/worktrees/`, `home-redesign-exploration`, `security-advisories`, `v2-design-system`, `v2-home` and `v2-navigation` were clean at the heads above. The handoff was written in `v2-design-handoff`, which now carries the current redesign branch. Separate checkouts `../Squad6-gym` (`feature/sync-main-readme`, `e234bdf`) and `../Squad6-land` (`feature/design-pass`, `fdb9d4b`) were clean and untouched. No unfinished redesign edits need staging. The open decision, PR and unverified cases remain.

Generated projects, screenshots, logs and local browser harnesses under each worktree's ignored `build/` remain on disk. The navigation worktree has `build/bench/` and `build/verification/`. The main checkout has `build/v2-verification/{Squad-Six.html,iOS-on-this-Mac.md,Android-on-this-Mac.md}` with earlier results. Those guides reference historical test copies. Use current branches for retests. Do not clean or prune worktrees, overwrite environment files or commit local artifacts.

### Recover the approved reference

On the original Mac, use `.claude/worktrees/home-redesign-exploration/docs/home-exploration/`. Read `HYBRID.md`, `ART.md` and `GALLERY.md`. Inspect `hybrid.js`, `hybrid.css`, `home.html`, `home.js`, `fixtures.js`, `assets/` and `captures/d/`. This is the original HTML study. Keep its demo records, alternate designs and simulated actions isolated.

A verified, local-only Git bundle is saved at `~/Squad6-2.0/build/v2-navigation/Concept-D-156f640.bundle`. It contains the two exploration commits and requires ancestor `0ee3d4507e8c1edaa21551d51b6ae0163f659164`. A fresh GitHub clone alone lacks the study. For another machine, transfer the bundle privately, use a full clone with that ancestor, then run these commands only if the study branch is absent.

```sh
git bundle verify /path/to/Concept-D-156f640.bundle
git fetch /path/to/Concept-D-156f640.bundle refs/heads/feature/home-redesign-exploration:refs/heads/feature/home-redesign-exploration
git worktree add ../s6-study feature/home-redesign-exploration
```

From the study worktree root run `node docs/home-exploration/serve.cjs`. Open [winter before starting](http://127.0.0.1:4176/?view=d&state=train&season=winter) or [all four seasons](http://127.0.0.1:4176/?view=seasons). Use the normal training day as the primary comparison.

## Production implementation

Node 24, pnpm 11.1.2, TypeScript, Expo SDK 58, React Native 0.88.1, React 19.3 and Expo Router. Use S6 Dev, a native development build. Expo Go lacks required modules. Before API changes read the matching versioned Expo documentation per AGENTS.md. Keep native configuration in app config and plugins. Web uses Next.js 16 App Router. Read installed Next docs before changing it. See [architecture](architecture.md) and [data integrity](data-integrity.md).

- Under `apps/mobile/src/`, `app/_layout.tsx` owns the protected stack, providers and session gates. `app/+native-intent.tsx` preserves invites through onboarding. `app/(tabs)/_layout.tsx` owns NativeTabs. Keep existing route names, back behavior and notifications. Shared UI lives in `components/`, feature-specific views and readers in `features/`. Replace the existing presentation in place.
- Preserve Supabase Auth, SecureStore, Postgres/RLS, existing APIs, the workout store, verification, points and RevenueCat. `packages/shared` contains shared rules and schemas. Never invent scores, engagement or eligibility. Keep precise locations, private health information and routes out of shared views. Core competition remains free. Nutrition is optional.
- `apps/mobile/app.json` is prepared for **2.0.0**. Private package versions remain independent. Preserve `app.config.ts` variants and EAS remote build numbering. No tag, release or promotion has been made for this redesign.

### Phase 1 · Shared system

Use [DESIGN.md](../apps/mobile/DESIGN.md), [tokens](../apps/mobile/src/theme/tokens.ts), [theme](../apps/mobile/src/theme/theme.tsx), [font registration](../apps/mobile/src/theme/fonts.ts) and [Showcase](../apps/mobile/preview/Showcase.tsx). Use `useTheme()`, `T` and the existing type variants. `Field` keeps identity surfaces navy in light appearance. Preserve Bold Text, scaling, contrast and font-load fallbacks.

| Role | Production values |
|---|---|
| Ground, surface, raised | `#071421` · `#112236` · `#192F45` |
| Text, secondary, muted | `#E8EFF5` · `#CAD7E3` · `#AFC1D1` |
| Accent, pressed, onAccent, accentText | `#3BE9C9` · `#27C7AD` · `#042620` · `#42ECCB` |
| Separator, strong boundary | `#293C4E` · `#708AA0` |
| Success, warning, danger, info, achievement | `#88E5AA` · `#FFC477` · `#FF978A` · `#9ADFFA` · `#F5CD77` |

- Barlow Condensed 800 italic for brand, workout title and place. Upright 600/700/800 for display, timers and stats. Figtree 400/500/600/700 for reading, headings and controls. Use tabular numerals. Eight files load individually through `expo-font` and `@expo-google-fonts`. [SIL OFL notices](../apps/mobile/assets/licenses). Daily title 46/52 or 36/42 compact, body 17/24, caption 13/18, action 18/24.
- Keep 20 pt sides, 24 pt section breaks, 56 pt controls, 48 pt targets. Stack at larger type. Aim for 4.5∶1 body contrast and 3∶1 controls. Use `PressScale`, reduced motion and shared 150/210/300/420 ms timings.
- Reuse `Screen`, `SectionHeader`, `ListRow`, `Button`, `IconButton`, `TextField`, `Choice`, `Segmented`, pages with the `sheet` options and native confirmation. Use `Avatar`, `SquadEmblem`, `SquadRoster`, `WeekCalendar`, `RankSummary`, `SeasonArt`, `Trophy`, `Toast`, `Skeleton`, `EmptyState` and `Notice`. Refer to the component inventory for feature-specific controls. Existing feature components still need their own visual passes.

[Season mapping](../apps/mobile/src/theme/seasons.ts) uses `seasonPrint(periodId)` and shared `periodById`. Use the authoritative period and shared `currentSeason()` fallback for labels. Keep the First Light edition immutable and add future editions by period. Each local 1320 × 660 WebP matched the study byte for byte at handoff. The original generation record is in the study’s `ART.md`.

| Season | File under `apps/mobile/assets/images/seasons/first-light/` | Accent |
|---|---|---|
| Winter | [alpine.webp](../apps/mobile/assets/images/seasons/first-light/alpine.webp) | `#9ADFFA` |
| Spring | [spring.webp](../apps/mobile/assets/images/seasons/first-light/spring.webp) | `#BBEF98` |
| Summer | [summer.webp](../apps/mobile/assets/images/seasons/first-light/summer.webp) | `#FFC48B` |
| Fall | [fall.webp](../apps/mobile/assets/images/seasons/first-light/fall.webp) | `#FFC477` |

### Phase 2 · Home on dev

[Existing Home route](../apps/mobile/src/app/%28tabs%29/index.tsx) · [feature directory](../apps/mobile/src/features/home) · [visual QA and state gallery](v2-review/README.md).

- `training-header.tsx` renders branding, profile, seasonal illustration and the personalized action. `presentation.ts` derives the display from actual data. `sections.tsx` groups weekly goal, six seats, recent teammate activity and city standings. `use-home.ts` refreshes the existing readers on focus, foreground and local date change. `useGymToday` and the workout store own training and recovery. Keep saved invite priority, imports, plan edits and pull to refresh.
- Check first use, setup, Start, Resume, pause, completion, pending sync, rest, missed training, offline and partial failures. Preserve zero vs unavailable, unranked vs zero score, and accepted vs pending points. Show a gap only when the standings response supports it. Never reconstruct scores.
- Teammate summaries establish recorded completions. Live and rest signals currently apply only to the signed-in athlete. Missing data cannot imply inactivity or an empty squad. The weekly goal RPC supplies the count. If 28 history records cannot establish dates, keep the count and mark dates unavailable. The Apple Health connection setting cannot establish wearable ownership.

### Phase 3 · Navigation

[Native before and after, comparison, links and flows](v2-review/navigation.md) · [original D navigation study](v2-review/navigation-study.png).

| Choice | Paths and cost |
|---|---|
| Current, retained in #226 | Home / Squad / Standings / Nutrition / Social. One tap to the diary. Home → Start or Resume, View plan for today, method link for the full program |
| Preview only | Home / Squad / Workout / Compete / Social. One tap to the full program from another tab. Nutrition moves to Home beside the avatar and to Profile, adding a tap from other tabs. Compete labels the existing Standings destination |

**Recommendation pending Caleb’s choice** · Keep the current order. Home already gives immediate workout access. Compare program discovery from Squad against meal logging from another tab. Both arrangements use Home → avatar → Profile → Settings. Home's season link now opens the current season whatever was picked in Standings before. Do not move routes or ship the alternative without approval.

#226 centralizes native labels, symbols, unread badge and inset tests in `src/theme/tabs.ts` and `tabs.test.ts`. The iOS clearance uses the larger of the measured inset and the existing 88 pt allowance on tab screens. Verify pinned actions and Social list endings. It also removed orphaned root declarations for `plan-workout`, `plan-preview` and `guide-moves`. No route file was removed.

Open a tab from code with `openTab` (`src/lib/tab-link.ts`), never with `navigate` or `push`: those stack a second set of tabs. A screen that a link can point at reads the link with `useTabChoice`. When a screen moves, add its old address to `packages/shared/src/app-address.ts`. Run `apps/mobile/preview/flows/links.yaml` after changing any of this and after every Expo SDK upgrade.

## Remaining presentation inventory

At `e525644` there are 47 screen files, six layouts and one native intent handler. Home is the only routed screen with the new presentation. System components and #226 affect other screens without completing them. Below are all other 46 screen stems relative to `apps/mobile/src/app/`. Use separate `feature/v2-<suffix>` branches per row. See the [inventory and audit](v2-design-roadmap.md#inventory-at-baseline) for embedded states.

| Phase · suffix | Screen stems | Remaining work |
|---|---|---|
| 4 · authentication | `sign-in`, `reset-password`, plus the new `email-sign-in` and `change-password` | Done on `feature/v2-authentication`. Test real Apple and Google accounts and the way back from the confirmation email |
| 4 · onboarding | `onboarding` | Done on `feature/v2-onboarding`. Test a release build, Android and assistive technology |
| 5 · training-program | `strength`, `strength-plan` | Done on `feature/v2-training-program`. Test Android and assistive technology |
| 5 · exercises | `exercise-picker`, `exercise`, `reorder` | Done on `feature/v2-exercises`. Test Android, older iOS and assistive technology. Upload the clips again once it is merged |
| 5 · training-history | `past-workout/[id]`, the new `history`, the lists on Profile and Home | Done on `feature/v2-training-history`. Test Android and assistive technology |
| 6 · active-workout | `workout`, `import-workout` | The gym workout is finished on `feature/v2-active-workout`, the page after it on `feature/v2-workout-finish`, the picture people share on `feature/v2-workout-share`, adding a workout from another app on `feature/v2-import-workout`. Left: a way back to a running workout from every tab |
| 7 · squad | `(tabs)/squad/index`, `squad-settings`, `squad-commitments`, `edit-commitments`, `squad-page/[id]`, `create-squad`, `join` | Six people, activity, recruitment, invitations, management, rules and goals |
| 8 · competition | `(tabs)/standings/index`, `hall-of-fame` | Season, individual and squad rankings, filters, history, challenges, events and results |
| 9 · achievements | `achievement/[id]`, `recap` | Awards, cabinet, featured badge, trophy states, recap, reveal and sharing |
| 10 · social | `(tabs)/social/index`, `social-new`, `social-post/[id]`, `media-viewer`, `chat`, `messages/index`, `messages/[id]`, `follow-list`, `athlete/[id]` | Posts, activity, reactions, comments, media, profiles, private messages, moderation and privacy |
| 11 · nutrition | `(tabs)/nutrition/index`, `nutrition-setup`, `nutrition-goals`, `nutrition-week`, `weight`, `log-food`, `meal`, `quick-add`, `barcode`, `describe-meal`, `read-label` | Diary, macros, search, scan, insights, pricing, management and restore where supported |
| 12 · profile | `profile` | Edit, career, history, records, badges and trophy cabinet |
| 12 · settings | `settings`, `notification-settings`, `blocked-people`, `training-places`, `training-place` | Account, permissions, devices, privacy, training, notifications, location, support and deletion |
| 13, 14 · motion / visual-qa | All routes, layouts and overlays | Reduced motion, performance, large text, accessibility, parity and regressions |
| 15 · marketing | `apps/web/src/app/route.ts` and `apps/web/src/home/page.ts` | Replace presentation using approved app captures. Preserve legal/support routes, admin, APIs and real store destinations |

Each phase owns its sheets, modals, dropdowns, alerts, keyboard and validation, confirmations, notifications, loading, empty, offline, error, denied and success states. Review shared surfaces again in Phases 13 and 14. Confirm the current functional status of Health Connect, store products, RevenueCat sandbox and recognition credentials with the implementation owner. Do not promise live purchases, sponsors or awards without backing data and approval.

## Reproduce and verify

Use a terminal in the appropriate worktree root. Install with `pnpm install --frozen-lockfile`. Each line below is an independent command from that root. Generated previews live under ignored `build/`. Stop only the Metro instance you started before regenerating that same preview.

```sh
node scripts/preview-design.mjs && (cd build/design && pnpm exec expo start --localhost --dev-client --port 8151 --max-workers 1)
node scripts/preview-design.mjs train && (cd build/home && pnpm exec expo start --localhost --dev-client --port 8150 --max-workers 1)

# The two tab arrangements
node scripts/preview-design.mjs train current && (cd build/tabs-current && pnpm exec expo start --localhost --dev-client --port 8153 --max-workers 1)
node scripts/preview-design.mjs train workout && (cd build/tabs-workout && pnpm exec expo start --localhost --dev-client --port 8154 --max-workers 1)
```

In S6 Dev select the matching server. For Home replace `train` with `first`, `active`, `paused`, `done`, `pending`, `rest`, `missed`, `returning`, `new`, `solo`, `partial`, `disconnected`, `names`, `loading`, `offline`, `error`, `opening`, `closing`, `spring`, `summer` or `fall`. Metro substitutes isolated providers from `apps/mobile/preview/`. Navigation destinations are samples. No actual sign-in, workout or score is created.

For #226 start the corresponding fresh sample, then run `maestro test apps/mobile/preview/flows/current.yaml` or `maestro test apps/mobile/preview/flows/workout.yaml` from its root with one QA simulator selected. [Interactive browser comparison](http://127.0.0.1:4178/) depends on a local process. The same Mac has a self-contained fallback, `open "$HOME/Squad6-2.0/build/v2-navigation/Squad-Six-Navigation.html"`. No web preview port is a production route.

For the real app follow [mobile setup](mobile-setup.md). Use existing authorized development configuration, `EXPO_PUBLIC_APP_VARIANT=development`, the public Supabase URL and publishable key. Run `pnpm --filter @squad-six/mobile start`. S6 Dev uses `com.squadsix.app.dev` and `squadsix-dev`. Never commit credentials. Use a permitted test account for signed-in flows.

### Evidence and open verification

| Environment | Verified | Remaining |
|---|---|---|
| Local checks | Clean handoff base passed frozen install, lint, typecheck, 754 unit tests with 27 skipped, Next build and 22 browser E2E. #226 passed 758 with 27 skipped and 22 E2E. Both production Hermes exports succeeded on #226 without the checked preview portraits or markers | Repeat tests on each new head. Exports establish bundling only |
| Browser | [Home gallery](v2-review/README.md), [system](v2-review/system.png), [controls](v2-review/controls.png), [sheet](v2-review/sheet.png). React Native Web checks at 360×800, 375×812, 390×844, 393×852, 412×915 and 430×932 with simulated enlarged text | Confirm platform text scaling, icons, gestures, keyboards, safe areas and assistive tech natively |
| iOS simulator | Existing S6 Dev binary on iPhone 17, iOS 27.2. [Baseline](v2-review/before.png), [Home](v2-review/ios/home-top.png), [active](v2-review/ios/home-active.png), [scroll end](v2-review/ios/home-standings.png), [gallery](v2-review/ios/system-winter.png). Isolated Home and tabs, four prints, sheet, tab round trips, both sample Nutrition paths and warm `squadsix-dev://strength` in the alternative. Actual [Welcome](v2-review/ios/app-welcome.png) and [Sign in](v2-review/ios/app-signin.png) reached without submitting credentials | Clean native rebuild, password recovery, saved workout after termination and long lists. Signed-in sessions, cold links, notifications, invites and unread counts were checked on 24 December ([results](v2-review/navigation.md#checks-and-remaining-work)) |
| Android | Hermes export only. Last Mac inspection found no Android Studio, SDK, ADB, AVD, emulator or attached Android handset | Configure JDK 17 and SDK, check `adb devices -l`, prefer a test handset on this 8 GB Mac. Use an isolated checkout with dev config, run `pnpm exec expo run:android` from `apps/mobile`, test system back, gestures, keyboard, TalkBack and capture screens |
| Physical devices | Neither platform verified | Test iPhone and Android, VoiceOver, TalkBack, maximum text, light/dark, reduced motion, permissions, hardware integrations, persistence and performance |

The first iOS failures occurred during simulator migration before installation. SpringBoard later recovered. Check `xcode-select -p`, `xcrun simctl list devices available` and `xcrun simctl bootstatus <UDID> -b` before launching. On a Mac with 8 GB, most of a simulator's start goes into about 45 wallpaper processes. `xcrun simctl spawn <UDID> launchctl disable user/$(id -u)/com.apple.PosterBoard` switches them off for good in that one simulator. The load then stayed around 11 to 15 instead of over 200, though iOS still took about 20 minutes for its own data on the first start. Wait for XCTest if Maestro times out. Use single-worker Metro. Capture with `xcrun simctl io <UDID> screenshot <file.png>`. For a fresh native build use an isolated checkout and `pnpm exec expo run:ios` in `apps/mobile` with development configuration. The focused-field footer overlap was corrected in #218 ([before](v2-review/ios/keyboard-before.png), [after](v2-review/ios/keyboard-after.png), [Next](v2-review/ios/keyboard-next.png)). Phase 4 replaced that fix and retested it ([checks](v2-review/authentication.md#checks)). Earlier Expo Doctor results were 19/20 with 16 suggested SDK updates and an existing `templates.ts` / `ladder.ts` cycle. Coordinate dependency changes separately.

## Next steps for the incoming agent

1. Run `git worktree list`, `git status -sb`, `git fetch origin dev` and `gh pr list`. Check the state of the `feature/v2-navigation-links` PR. Resolve any new required failures before opening dependent redesign PRs. Ask Caleb which five tabs to keep if that is still open.
2. Phase 8, the standings. Phase 7 is done: the Squad tab ([review](v2-review/squad.md)), Squad settings and the commitments ([review](v2-review/squad-settings.md)), inviting, joining and starting a squad ([review](v2-review/squad-invitations.md)), and a squad's public page ([review](v2-review/squad-page.md)). Matching people without a squad needs a product decision and a migration first. Every phase draws the artwork it needs and adds it to the [manifest](asset-manifest.md) and the gallery. **Run `scripts/check-migrations.sh origin/dev` before pushing a migration.** Three open PRs have one (#229, #234, #252), and all three should be in `dev` before the next promotion.
3. For every feature capture before, render and refine, test real interactions, record evidence and gaps in the design ledger. Run `pnpm lint && pnpm typecheck && pnpm test && pnpm build && pnpm test:e2e` plus applicable audits. Keep the PR focused against `dev`. No direct protected pushes, auto-merges, schema changes or deployments. Promotions remain `dev → qa → staging → main` with explicit human approval.
4. Before release reconcile every route and inline state, remove obsolete UI, confirm privacy and licensing, test real account → plan → workout → verified results → squad → recap and sandbox restoration, then prepare release notes. See [release gate](v2-design-roadmap.md#version-and-exit-gate).
