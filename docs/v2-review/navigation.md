# Phase 3 · Primary navigation

**Recommendation** · Keep Home, Squad, Standings, Nutrition and Social for this PR. Home already offers one-tap Start or Resume. A Workout tab shortens the trip to the full program from another tab. It also moves a frequent meal-logging destination away from the bottom edge. The open question is how often people plan from elsewhere compared with how often they open the diary. We have no usage data yet.

| Before · Home on dev | Current order · updated | Alternative · Workout in center |
|---|---|---|
| ![Original five tabs with numbered standings icon](ios/home-top.png) | ![Updated Home with trophy and visible Nutrition tab](navigation/current.png) | ![Workout and Compete tabs with Nutrition beside profile](navigation/workout.png) |

These iPhone 17 simulator captures use the S6 Dev client on iOS 27.2. The baseline comes from the merged Home review. The Home and tab source was unchanged between that capture and the start of Phase 3. Both candidates use the same training-day record. Select a capture for a closer look.

## How the paths compare

| Task | Current order | Workout alternative |
|---|---|---|
| Start or resume | Home → Start or Resume | Same |
| Review today's session | Home → View plan | Same |
| Training program from Squad | Home → Full gym or Bodyweight | Workout |
| Competitions | Standings or season on Home | Compete or season on Home |
| Nutrition from Squad | Nutrition | Home → Nutrition or Home → avatar → Nutrition |
| Profile and preferences | Home → avatar → Settings | Same |
| Social and private squad activity | Social and Squad remain separate | Same |

The current order gives Nutrition equal visibility with free features. The alternative emphasizes the training plan and keeps the active workout full screen. Its Nutrition shortcut sits on top of the landscape. With larger text the shortcut becomes an icon with a screen-reader label. A second labeled entry stays in the profile sample. The alternative uses the existing Standings destination under the Compete label. It does not imply approval to move production routes.

## Implementation

- The app still uses Expo Router NativeTabs and its existing stacks. The native selection pairs mint with a filled symbol on iOS or the Material indicator on Android. Android requests persistent labels. Native test identifiers use the route key. The unread badge comes from the original subscription.
- Home's floating-bar clearance now applies to tab content, pinned footers and the Social list. The larger of the measured bottom inset and the existing iOS allowance wins. Detail screens and Android use their own measured insets. Native interactions, keyboard policy and back behavior remain with the system.
- Removed orphaned declarations for `plan-workout`, `plan-preview` and `guide-moves`. None had a route file or inbound reference. All existing screens, invite handling, notification routing, authentication guards and workout transitions remain in place.
- Only the generated comparison projects change navigation for the study. The real Home rendering tree uses isolated sample data. The other destinations are route summaries. No live data, purchases or workout writes occur.

## Reproduce

Use Node 24, the repository’s pinned pnpm and an existing S6 Dev client. Install with `pnpm install --frozen-lockfile` at the repository root. Run one example per terminal.

```sh
node scripts/preview-design.mjs train current
cd build/tabs-current
pnpm exec expo start --localhost --dev-client --port 8153 --max-workers 1
```

```sh
node scripts/preview-design.mjs train workout
cd build/tabs-workout
pnpm exec expo start --localhost --dev-client --port 8154 --max-workers 1
```

Open the appropriate server in S6 Dev on the simulator. Start each check from a fresh training-day preview. Run the matching flow from the repository root with only the QA simulator selected.

```sh
maestro test apps/mobile/preview/flows/current.yaml
maestro test apps/mobile/preview/flows/workout.yaml
```

## Checks and remaining work

| Current · end of scroll | Alternative · program | Alternative · resume |
|---|---|---|
| ![Season workouts row above the floating tab bar](navigation/end.png) | ![Program sample and light status text over navy](navigation/program.png) | ![Resume state with Home selected after a round trip](navigation/resume.png) |

- Native iOS · Maestro visited all five production-order tab destinations and verified scroll retention after a Squad round trip. In the alternative it checked the program, competition, Nutrition from the masthead and profile, Settings and back, then Start → Squad → Home → Resume. The actual account and workout services were outside these samples.
- React Native Web · Local comparison tested with Playwright at 360×800, 375×812, 390×844, 393×852, 412×915 and 430×932 plus simulated 150% text. The browser adapts symbols, navigation and insets. Verified both arrangements, session changes, the profile links and the small-screen switcher.
- The first program capture showed dark status text on navy. After switching the sample to light status text, a repeat capture confirmed contrast. Opening `squadsix-dev://strength` from Home in the running alternative preview selected Workout and displayed the program. Signed-in and cold launches still need separate coverage.
- Local checks · Frozen install, four dependency audits (full, high, production and development), lint, types, 758 passing unit tests with 27 skipped, web build and 22 passing browser E2E tests. Both production Hermes exports completed. Neither contained the sample markers or preview portraits checked.
- Remaining · Run the signed-in app on hardware. Check Android system back, gesture navigation, the keyboard over Nutrition forms, notification and invite links from cold launch, light appearance, VoiceOver, TalkBack and maximum text size. Confirm real unread counts, scroll clearance in long lists and workout recovery. No native Android or physical-device run is claimed.
