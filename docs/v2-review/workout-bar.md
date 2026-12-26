# Phase 6 · Back to a running workout

A bar above the tab bar for as long as a workout is open. It says what comes next, shows the time or the rest that is left, and one tap leads back. It completes Phase 6, after [the live workout](live-workout.md), [the page after it](workout-finish.md), [the picture people share](workout-share.md) and [a workout from another app](import-workout.md).

## Before and after

Before, someone who left a workout to look at the squad had no sign of it on any tab but Home. To see how long the rest still was, they had to go to Home first and open the workout from there:

![Squad, Standings, Nutrition and Social during a workout before](workout-bar/before.jpg)

Now:

![All five tabs during a workout now](workout-bar/after.jpg)

Simulator captures of the real app on a local backend. The account is test data.

## The idea

A rest is two minutes long, and two minutes is when people look at their squad. The bar lets them, and gets them back in time.

Its picture is the same as in the workout: the mountain of the exercise that is next. Every logged set brings the light further down it, and the sun comes up while the rest runs out. A glance is enough, also from a phone that lies on a bench.

![A set, a rest, its end, a pause, everything done, no exercises yet, a long name, and a workout without sets](workout-bar/states.jpg)

## What changed for people

| Situation | Before | Now |
|---|---|---|
| On another tab during a workout | Nothing shows that it is running | What is next, and the time or the rest |
| A rest ends there | A banner over the page | The bar says "Go", with the buzz and the sound. No banner over what is being read |
| A rest ends on a page over the tabs, like Settings, or in another app | A banner | The same banner, because the bar can't be seen there |
| A paused workout | Only Home knew | Amber, on every tab |
| The app was closed and a notification or link opens it past Home | The workout was missing until Home was opened | It is there at once, on whichever screen opens |
| Everything is logged | Only in the workout | "All 20 sets done. Finish when you're ready" |

It has one action, to open the workout. Pause and Finish stay there, so nobody ends a workout by a tap beside a tab.

No database change. What is saved, sent and counted is as before.

## Decisions

- **It also shows on Home,** where the large button already says Resume workout. The bar would otherwise jump in and out on the way through the tabs, and it shows the rest, which Home doesn't.
- **It answers part of the question about the tabs** ([comparison](navigation.md)). The study said a Workout tab is worth its place if people often come back to a session from other tabs. They can now do that from every tab, without giving up the food diary's.
- **The tab bar never shrinks on scrolling.** iOS would then squeeze the bar between two buttons, and the clock with it.

## How it works

- iOS 26 has a place for this above its floating tab bar, the one the Music app uses for what is playing. The bar goes there as `NativeTabs.BottomAccessory`, so it moves and lies like the rest of the system. Older iPhones and Android have no such place. There `components/above-tabs.tsx` draws the same bar.
- `useAboveTabs` tells every tab how much of its bottom is covered, with or without the bar. `Screen` and the Social feed use it, so the last row and a pinned button always stand clear.
- `momentOf` in `features/strength/live/moment.ts` says what a workout is about right now: a rest, its end, a timed set, a pause, done, or empty. The live workout, its picture and the bar all ask the same function. `barWords` turns that into the two lines.
- `SunriseNear` draws the one mountain, from the same parts as the workout's range. The figure renders once a second, the rest of the bar only when something changes.
- The app's outer layout restores an open workout as soon as it knows who is signed in. Until now only Home did, each time it came into view.
- `watchWorkout` counts who shows the countdown, so the banner only stays away while one of them is really in sight.

## Checks

- iPhone 17 simulator, iOS 27.2, on a local backend, with real taps · Opened from a tab and back to the same tab. Every tab at its top and at its end. The room is given back on every tab after the workout.
- The end of a rest, once on a tab and once on Settings, watched for several seconds each.
- Started from closed by a link into Squad and into the chat, with a workout running. A new account in onboarding, and changing accounts: each sees only its own workout.
- In light, and at a very large text size. The bar has one height, so its text grows a little and the page's text grows fully.

![Squad and Nutrition in light, Home and Social at a very large text size](workout-bar/light-and-large.jpg)

- Other sizes · Drawn at five sizes inside the same simulator, not run on those devices.

![At 360 × 800, 375 × 812, 390 × 844, 393 × 852 and 430 × 932](workout-bar/sizes.jpg)

- Where the phone has no place of its own for it · Drawn by the app on the same simulator with that switched off.

![Home, Squad, Standings, Nutrition and Social with the bar drawn by the app](workout-bar/own.jpg)

**Not checked** · An iPhone before iOS 26, Android, VoiceOver, TalkBack and physical devices. A screen reader should get the exercise, the set and the time as one button that "opens your workout".

## Known

- A forgotten workout keeps its bar until it is finished or discarded. The server closes it 12 hours after its start, as before.
- The time on the lock screen and in the Dynamic Island would be the next step. That needs a native extension and a new build, so it is an idea for after 2.0.0.
