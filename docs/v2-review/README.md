# Squad Six 2.0.0 • Home review

[Rollout and screen inventory](../v2-design-roadmap.md) · [Component system](../../apps/mobile/DESIGN.md) · [Design system PR](https://github.com/calebngakinono/Squad6-2.0/pull/218) · [Home PR](https://github.com/calebngakinono/Squad6-2.0/pull/219)

## Daily use

| Before on iOS | Training day | Scroll to standings |
|---|---|---|
| ![Former Home with a long workout preview before the action](before.png) | ![Winter workout, commitment and six squad members](home/training.png) | ![Activity followed by individual and squad city standings](home/standings.png) |

The first image is S6 Dev on iOS at the integration baseline. The new images are rendered from the actual Home code through React Native Web with isolated sample responses and adapted platform icons, insets and motion. They show the content area. Native tabs and system chrome require device review. The community portraits come from the existing repository demo media. No fixture enters the app route.

Try to find the next workout, change today's plan, see who has shown up, and check the points needed to move ahead. The action opens the existing training flow. The method link leads to program options. Profile keeps season, history and settings within reach. Standings remain together below the roster and the latest teammate workout.

## Session priority

| Active | Complete | Rest |
|---|---|---|
| ![Resume active training](home/active.png) | ![Accepted contribution](home/done.png) | ![Scheduled rest and next session](home/rest.png) |

| First visit | Incomplete team | Pending sync |
|---|---|---|
| ![Setup and no squad](home/new.png) | ![Four members and two open seats](home/partial.png) | ![Local finish without confirmed points](home/pending.png) |

## Season and status

| Spring | Summer | Fall |
|---|---|---|
| ![Spring valley](home/spring.png) | ![Summer coast](home/summer.png) | ![Fall trail](home/fall.png) |

| First day | Final day | Offline |
|---|---|---|
| ![Season opening and unranked entries](home/opening.png) | ![Final day, results provisional](home/closing.png) | ![Local program during a connection error](home/offline.png) |

| Larger text | Long names, missing photos |
|---|---|
| ![Simulated 150 percent text](home/large.png) | ![Long team and workout names](home/names.png) |

## Native iOS follow-up · 22 December 2026

| Home before training | In progress | Scrolled to end |
|---|---|---|
| ![Home with native tab icons and winter artwork](ios/home-top.png) | ![Live indicator and resume state](ios/home-active.png) | ![Season workouts clears the tab bar](ios/home-standings.png) |

S6 Dev on an iPhone 17 simulator running iOS 27.2 rendered these screens with the lockfile subsequently merged in [#220](https://github.com/calebngakinono/Squad6-2.0/pull/220). The samples load the real Home presentation and native tabs, with controlled responses and outbound actions. Maestro opened the [sample plan alert](ios/home-plan.png), verified a listed exercise, started the sample, verified Resume, scrolled through standings and returned from the Squad sample with scroll and workout state preserved. A first run matched the text of the squad ranking instead of its tab. A separate test targeted the visible native tab and verified both destinations. The seasonal artwork, condensed title, Figtree text, avatar photos, status marks and SVG crest rendered. The tab bar overlays content during scroll as expected on this OS. The last row and values are reachable above it.

The signed-out screens were redesigned after this review: [signing in, creating an account and passwords](authentication.md). [Welcome](ios/app-welcome.png) and [the earlier sign in](ios/app-signin.png) use the actual mobile entry, local development configuration and the regular onboarding and authentication routes. No credentials were submitted. A separate 23 December test on the real sign-in route found the keyboard pushed the account link over the focused input. The #218 correction passed native Email and Next to Password checks. See [the before and after frames](../../apps/mobile/DESIGN.md#fields-the-keyboard-and-the-pinned-button). These same-client captures do not establish signed-in data access or end-to-end workout persistence. There was no clean native recompilation. Browser images elsewhere on this page remain separate.

## How to inspect

In this worktree install locked dependencies if needed, then run the following from the repo root.

```sh
node scripts/preview-design.mjs train
cd build/home
pnpm exec expo start --localhost --dev-client --port 8150
```

Use the installed S6 Dev client on a simulator. Home is the real screen. The isolated preview replaces the session, data and action providers, including a local Start → Resume transition. Opening an outbound link explains its destination. No accounts, uploads, permissions, scores or actual workouts are created. For the normal app, use [mobile setup](../mobile-setup.md) and an authorized development account.

To change the sample, stop Metro and regenerate from the root with `train` replaced by `active`, `paused`, `done`, `pending`, `rest`, `missed`, `returning`, `first`, `new`, `solo`, `partial`, `disconnected`, `names`, `loading`, `offline`, `error`, `opening`, `closing`, `spring`, `summer` or `fall`. With no argument the script builds the separate component showcase under `build/design`. Both projects stay outside the production routing tree.

## Navigation

![Original Concept D navigation alternatives](navigation-study.png)

The app keeps its five tabs until Caleb chooses. [Both arrangements, how the paths compare and the recommendation](navigation.md). The current one gives Nutrition a direct destination. A Workout tab would shorten access to plans from elsewhere in the app and move Nutrition into Home and profile. Home's season link now always opens the current season, whatever was picked in Standings before.

## Verification and limits

- Visual review covers 360 × 800, 375 × 812, 390 × 844, 393 × 852, 430 × 932 and 412 × 915, plus simulated 1.5× and 2× text. Browser automation checked overflow, button bounds, the plan action, Start → Resume and access to the last row by scrolling. Reviewed 21 Home scenarios. Fixed a wrapped plan link at 360, legibility on the sunlit ridge, initials touching status labels and cramped large-text weekday labels. Full names are available through accessible labels.
- An approved workout comes from the training store. The app shows the server's points only when a score is accepted. The weekly RPC supplies the goal and number of days. Date marks require matching history. If the most recent 28 records cannot establish a week, the count remains and dates are marked unavailable. A scheduled rest day, an active session and a completed score are different signals.
- The squad feed contains completed summaries. It does not grant access to private teammate schedules or live sessions. Live and Rest on Home are shown for the signed-in athlete only. A completion check uses the recorded local date compared with today's device calendar label. Home-zone boundaries remain server-owned. The health link describes the actual iOS connection setting, without inferring device ownership.
- The app has no parallel navigation or score calculation. The old Home visual panel, oval and lane implementation was removed. Existing tests and the pure historical helpers they exercise remain outside the app import graph.
- The first simulator failed migration and the original test driver timed out. A fresh simulator reproduced a MobileSafari migration watchdog event and a CoreLocation migration error before app installation. SpringBoard became usable later. Launching the dev client with its initial URL and waiting for XCTest allowed the iOS checks above. Android has no SDK or AVD on this host. Physical devices, Android, system text scaling, screen readers, deep links, performance, signed-in data and end-to-end workout persistence still need verification.
