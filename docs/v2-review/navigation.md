# Phase 3 · Primary navigation

**Recommendation, Caleb to decide** · Keep Home, Squad, Standings, Nutrition and Social. Starting a workout is one tap from Home in both arrangements, so a Workout tab only shortens the trip to the full program. It would cost the food diary its tab, and a diary is opened for every meal. If training should be easier to find, a clearer program entry on Home (Phase 5) does that without moving anything. The other reason for a Workout tab was coming back to a session from elsewhere in the app. [A bar above the tabs](workout-bar.md) does that now, from every tab. We have no usage data yet.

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

## Links, back and header buttons

Everything that opens a tab or a screen from somewhere else: Home's own links, notifications and invites. Each problem below was reproduced in the signed-in app on `dev` before it was changed.

| What a person did | Before | Now |
|---|---|---|
| Tapped "Winter ’27" on Home | Standings opened on whatever was picked there last, such as November's final results | This season, every time |
| Tapped an open place in the squad, looked at Activity, then tapped an open place again | Activity | Athletes, every time |
| Tapped "points this season" on Profile, then swiped back | A second set of tabs opened on top of Profile, and the swipe went back to Profile | The tabs already open come forward. Nothing is left on top |
| Tapped "You reached Bronze!" | Expo's "Unmatched Route" page | Squad → Challenges |
| Tapped any notification with the app closed | The right screen, but no back button and no tabs, and the back swipe did nothing. The only way out was to close the app | The same screen, over the tabs. Back goes to Home |
| Opened an invite with the app closed | Join, with no way back | Join, with Home underneath |
| Tapped a second invite while Join was open | The second squad was shown, but "Ask to join" sent the first squad's code | The second invite starts over with its own code |
| Followed an old or broken link | The same "Unmatched Route" page | "Wrong turn", with a way to Home, or to Welcome when signed out |
| Looked at a header button | Grey on navy, close to unreadable | Same colours as the header it sits in |

| Award notification · before | Now | Broken link · now |
|---|---|---|
| ![Expo's Unmatched Route page](navigation/link-before.jpg) | ![Squad challenges](navigation/link-after.jpg) | ![Wrong turn over the winter print](navigation/not-found.jpg) |

| Notification with the app closed · before | Now |
|---|---|
| ![Squad chat with no back button](navigation/launch-before.jpg) | ![Squad chat with a back button](navigation/launch-after.jpg) |

Simulator captures of the real app, signed in to a local test account. No production data.

**How it works**

- `openTab("/squad?view=members")` in `src/lib/tab-link.ts` is how code opens a tab. A screen above the tabs closes first. `navigate` and `push` never go back, which is what stacked a second set of tabs.
- Squad and Standings read what the latest link named with `useTabChoice`, and keep what is picked there after that. The tab button always comes back to what was picked.
- The choice lives in the screen, not in the address. Expo Router 58 puts a tab's first parameters back each time the tab comes into view again, which would undo the choice. The same code is in 58.1.2 and in the 59 canary.
- Notifications go through `openAddress`, and links from outside the app through `+native-intent`. Both ask `currentAddress` in `packages/shared` where a screen lives today. **When a screen moves, add its old address there.** A test reads every address in `supabase/migrations` and fails if one opens a screen that no longer exists.
- `app/_layout.tsx` handles a notification only once the app's screens are there. The tap that launched the app used to arrive while the root still showed nothing, and the router then stacked a second app on the first. The `(tabs)` anchor does the same job for links.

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

Open the matching server in S6 Dev on the simulator. Start each check from a fresh training-day preview. Run the matching flow from the repository root with only the QA simulator selected.

```sh
maestro test apps/mobile/preview/flows/current.yaml
maestro test apps/mobile/preview/flows/workout.yaml
```

`links.yaml` checks the links above on the real app instead of a preview. It needs S6 Dev open on Home and signed in to a local account whose squad has an open place. Run it after every Expo SDK upgrade, because the router's own behavior decides most of it.

```sh
maestro test apps/mobile/preview/flows/links.yaml
```

## Checks and remaining work

| Current · end of scroll | Alternative · program | Alternative · resume |
|---|---|---|
| ![Season workouts row above the floating tab bar](navigation/end.png) | ![Program sample and light status text over navy](navigation/program.png) | ![Resume state with Home selected after a round trip](navigation/resume.png) |

- Native iOS · Maestro visited all five production-order tab destinations and verified scroll retention after a Squad round trip. In the alternative it checked the program, competition, Nutrition from the masthead and profile, Settings and back, then Start → Squad → Home → Resume. The actual account and workout services were outside these samples.
- React Native Web · Local comparison tested with Playwright at 360×800, 375×812, 390×844, 393×852, 412×915 and 430×932 plus simulated 150% text. The browser adapts symbols, navigation and insets. Verified both arrangements, session changes, the profile links and the small-screen switcher.
- The first program capture showed dark status text on navy. After switching the sample to light status text, a repeat capture confirmed contrast. Opening `squadsix-dev://strength` from Home in the running alternative preview selected Workout and displayed the program. Signed-in and cold launches still need separate coverage.
- Links, back and header buttons · `links.yaml` passed on the final code. Real banner taps with the app open, in the background and closed. Invites and a broken link with the app closed, signed in and signed out: the invite code is still saved when signed out. A notification tapped during a workout closes that screen, the workout keeps recording, and Home offers Resume. A real unread count appears on the Squad tab and clears after reading. Header buttons checked in dark, in light, and while the appearance changes. "Wrong turn" checked at the default, a larger and the largest text size.
- Local checks for the links work · Lint, types, 763 passing unit tests with 27 skipped, web build and 22 passing browser tests.
- Local checks for the tab bar work · Frozen install, four dependency audits (full, high, production and development), lint, types, 758 passing unit tests with 27 skipped, web build and 22 passing browser E2E tests. Both production Hermes exports completed. Neither contained the sample markers or preview portraits checked.
- Remaining · Run the signed-in app on hardware. Check Android system back, gesture navigation, the keyboard over Nutrition forms, VoiceOver, TalkBack and the largest text size across the tabs. Confirm scroll clearance in long lists. Pushes were delivered by the simulator, not by Apple's servers. No native Android or physical-device run is claimed.
