# Phase 6 · A workout from another app

What happens when Squad Six finds a run, a ride or a class in Apple Health: the list on Home, the question whether it was yours, and the page after you said yes. Since the timer for other activities went, this is how every workout without sets ends. It follows [the page after a workout](workout-finish.md) and [the picture people share](workout-share.md).

## Before and after

Before, from left to right Home, the question, the question without readable heart rate, and the end:

![Home, the question and the end before](import-workout/before.jpg)

Now:

![Home, the question, the end and the rest of the page now](import-workout/after.jpg)

Simulator captures of the real app on a local backend. The account is test data. The workouts were handed to the app in place of Apple Health's answer, because the simulator has no watch.

## The idea

A gym workout ends with the sun over its own mountains. A run ended with a green check mark in a ring, as if it were a form.

It is the same moment, so it is now the same page. A run has no sets to build mountains from, so it stands in its season's landscape. While the app is asking, that landscape lies in the night. Say yes and the night lifts, "Done" stands in the sky, and the points take its place. Nothing slides away and nothing is replaced: it was the page of this workout all along.

![From the tap on "Yes, add it" to the points](import-workout/opening.jpg)

## What changed for people

| Situation | Before | Now |
|---|---|---|
| Found workouts on Home | A card with names, minutes and the app they came from | Rows with our own activity signs, when it was and how long. Three show, the rest on request |
| The question | In the middle of the page, away from the answers. "Did you just complete this workout?" also for one from Tuesday | Directly above the two answers. "Just" only within three hours |
| Can it earn points? | "It can earn points" whenever heart rate was there, also for a 12 minute walk or before points were being awarded | Uses the server's rules for the day it was done, and gives the reason if it can't |
| After adding | "+224 points" and a second button to see the workout | How the points add up, the week, the squad, new prints and what was measured, on one page. It can be shared |
| One from last week | "Counts toward your weekly goal" | Says last week, and shows that week with its days |
| Its name | "Running" when asked, "Run" once it was added | The same name before and after, for all 83 kinds the server knows |
| Why it earned nothing, when it is opened again later | Advice that can't help, like carrying the phone for steps, and "Apple Health can still add verification points" | Only what is true of a workout from another app |
| No connection | A message below everything else | Above the answers, and the workout stays in the list |

![Heart rate the app can't read, too short, last week, no connection, already there, nothing to add](import-workout/states.jpg)

No database change and no scoring change. What is imported, when, and what it earns is decided by the server as before.

## How it works

- `AfterWorkout` in `features/workout/finish/` is the end of every workout. `FinishedWorkout` gives it what only a gym workout has: its mountains and its sets. `features/workout/import/add-workout.tsx` gives it the question and what the watch measured.
- `SeasonDawn` draws the season's print with the night over it. `useOpening` holds the opening back until the workout is kept.
- The footer holds the question and its answers. Share and Done come 0.8 seconds after the answer, so a second tap can't land on Done.
- `whatCounts` in `import/counts.ts` writes the sentence before adding. It gets the rules through `useRulesAt`, which reads `scoring_rule_versions`. Without an answer it only says what is certain: "It counts for your week."
- `activityTitle` gives the names the server will store. A test reads them from the migration and compares all of them.
- `weekOf` in `finish/lines.ts` picks this week or last week. `weekStart` moved from Nutrition to the shared package, because both need it.
- `FoundWorkouts` replaces `DetectedWorkouts`. `CelebrationRing` had no other use and is gone.

## Checks

- iPhone 17 simulator, iOS 27.2, on a local backend, with real taps · Really added through the server: a run with heart rate (224 points), a ride and a hike from before points were being awarded, and one that joined a gym workout already there. "Not mine" and the list with more than three.
- The end of a gym workout, because it now shares this page · `preview/flows/workout-finish.yaml` passes, and a workout with 20 sets shows what it showed before.
- The opening, frame by frame, normally and with Reduce Motion, where it changes at once.
- The past workout of an import · With points, without heart rate and with the button to check again, and without points because nothing verified it and its neighbour.
- Seasons · The question and the end in all four. Only the landscape was switched for these pictures. The date is still that of the test workout.

![The question and the end in spring, summer, fall and winter](import-workout/seasons.jpg)

- In light, and at a very large text size. The question stays with its answers, and only the page behind it scrolls.

![In light and at a very large text size](import-workout/light-and-large.jpg)

- Other sizes · Drawn at five sizes inside the same simulator, not run on those devices.

![At 360 × 800, 375 × 812, 390 × 844, 393 × 852 and 430 × 932](import-workout/sizes.jpg)

**Not checked** · A real watch and Apple Health on a phone: the test workouts and their heart rate took the place of Apple Health's answers. The notification that opens this page was tried from inside the app only. Android, VoiceOver, TalkBack and physical devices.

## Found, not in this PR: two workouts close together can lose points

In scoring v1 a workout that starts less than two hours after another of the same kind is joined with it, and a kind of evidence only counts if **both** have it. The rule is approved ([scoring proposal](../scoring-proposal.md)) and does its job: nobody can split one workout into several.

It has a side effect. A gym workout logged here has its sets as evidence, one from a watch has its heart rate. Next to each other they have nothing in common, so **both end at 0 points**. In the test a gym workout lost the 220 points it had already earned as soon as a strength workout from the watch was added after it. When that one was removed, they came back.

Nobody can see that coming, and the page can only explain it afterwards. Scoring v2 doesn't join workouts ([app contract](../scoring-v2/frontend-integration.md)). Until then it needs a decision by Caleb: leave it for v2, or change it in v1 with a migration of its own.

## Known

- Several workouts are added one at a time. After each one, Done leads back to Home and the rest of the list.
- Distance measured by the watch is on this page, but never on a shared picture. What comes from Apple Health isn't shared ([data integrity](../data-integrity.md)).
