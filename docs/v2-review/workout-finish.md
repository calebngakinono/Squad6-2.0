# Phase 6 · After the workout

The page that opens when a workout is finished: what it earned, what it changed, and what was done in it. Second half of the active workout, after [the live workout](live-workout.md).

## Before and after

Before, from top to bottom:

![The finished workout before](workout-finish/before.jpg)

Now, from top to bottom:

![The finished workout now](workout-finish/after.jpg)

The first four seconds after Finish. The last picture shows the two new prints still in one ink, just before their colors come:

![From the last set to the finished page](workout-finish/opening.jpg)

Simulator captures of the real app on a local backend. The account and its workouts are test data.

## The idea

During the workout every logged set lights a piece of a mountain. Finishing it brings the sun up over exactly that range. So the picture someone worked on for an hour is also the reward, and no two workouts look the same. One big mountain after a session of one exercise is as true as eight small ones.

The page tells it in the order people ask for: what did I earn, what is new because of it, how is my week, what does it mean for my squad, and only then where the points come from and what was logged.

![The same workout in winter, spring, summer and fall](workout-finish/seasons.jpg)

## What changed for people

| Situation | Before | Now |
|---|---|---|
| The first look | A green box with the time as its largest figure, the points in a small pill, and a barbell watermark | The workout's own mountains, the sun coming up, and the points counting up in the sky |
| A first workout, a milestone, a streak | Nothing here. A notification came some time later | "New in your trophy cabinet", with the print. It is there in one ink as it was in the cabinet, and its colors are rolled on when it comes into view |
| New personal bests | A mint label in one of many tables | Counted in gold at the top, and named on each exercise |
| The week | A ring and "Goal reached this week" | The week's calendar with today's check landing in it, the streak, and the next session |
| The squad | Not on this page | The six, who trained today, and what this workout added to the squad |
| Without a squad | Nothing | "Find your squad" |
| What was done | A table for every exercise, five screens long, and it could still be edited by accident | One line for each exercise. A tap opens it |
| Where the numbers come from | Said in several places | "What was measured", each with its source, and what Apple Health added or can still add |
| Sharing | Three buttons in the middle of the page | One Share button next to Done. It leads to a picture, the squad's chat or a post |
| No points | A warning | "Saved. It counts for your week.", why, and what would earn points next time |
| Bad reception | "Scoring…" until everything was there | What the phone knows after five seconds. The rest comes in without moving what is being read |
| A workout without a plan | "Gym workout" | Named after what was trained: "Push", "Legs", "Full body" |
| Repeating one | "Last workout again" | Its own name |

No database change and no scoring change. The points are the server's, as before. The app only shows them later, when the sun is up.

![Saved on the phone, only the timer recorded it, too short, counted with the one before, left running, and a run](workout-finish/states.jpg)

Several new prints from one workout:

![Five new prints on one page](workout-finish/awards.jpg)

## How it works

- `app/workout.tsx` only decides which page shows: finished, live, or the plain timer for a run or a class that was started with an older version. It keeps the page that was showing until it has slid away.
- `features/workout/finish/` is the page. `dawn.tsx` draws the picture with `Sunrise` from the live workout and times the opening. It starts when the page's first frame is really on the screen, so a slow phone shows it whole and in order.
- `use-after.ts` reads what the workout changed as soon as it is saved: the week, the squad, the awards it brought, and the squad's points from the person's own ledger rows.
- `PrintReveal` rolls the colors onto a print. The achievements phase will use it too.
- The past workout page shares its parts: `WhatYouDid`, `Measured`, `Facts` and `shareCard`.
- Changed on the way, for every screen: `SectionHeader` keeps its action on the title's line, `Screen` can hold its place while parts come in above, and a pinned button can leave while a number is typed. On the training program, Start used to jump to the spot where the finger had just opened a weight.
- Removed: the finish trail, the week strip, the lanes, the exercise card and the old strength session.

## Checks

- iPhone 17 simulator, iOS 27.2, 402 × 874, on a local backend · Finishing with all sets done and through the question that comes earlier. Every result the server can give: counted, only the timer, too short, third of the day, counted with the one before, in review, not accepted, left running, and not scored yet with Try again. One new print, two and five, for a person and for the squad. A first workout by someone without a squad or a program. A long name. A saved gym. Leaving with Done, and opening the page again later.
- Bad reception · No connection: finished, left alone, and back online. Every answer three seconds late: the page opened after five seconds, and what was being read stayed within a line of its place when the rest came in.
- Apple Health · Its four other states were set by hand on the simulator: looking, no match yet, matched, and too late. A real match needs a device.
- Contrast · The white figures against the sky with the sun up, calculated from the drawing for the height they stand at. Large type needs 3∶1. The lowest is 3.7∶1, in spring.
- Reduce Motion · The sun stands where it belongs and nothing counts. "Done" and the points still take turns, because both at once can't be read.
- Read aloud · "Workout done. 220 points." is announced. The points, the facts and each exercise are one phrase each. VoiceOver itself was not used.
- Appearance · Light and dark.

![The page in light](workout-finish/light.jpg)

- Other sizes · Drawn at five sizes inside the same simulator, not run on those devices. The drawn phones have no status bar of their own, so the header sits higher in these pictures than it would on the device.

![The page at 360 × 800, 375 × 812, 390 × 844, 393 × 852 and 430 × 932](workout-finish/sizes.jpg)

- Text sizes · Default and a very large one.

![The page at a very large text size](workout-finish/large-text.jpg)

**Not checked** · Android. VoiceOver, TalkBack and physical devices, and with them the buzz at the end and a real match from Apple Health.

**Known**

- The picture that people share is still the old green box. It gets the workout's mountains in the next pull request.
- An imported workout still ends on the earlier page with its ring. It follows after that, together with a way back to a running workout from every tab.
- When the rest of the page comes in very late, what is being read can move by about one line.
