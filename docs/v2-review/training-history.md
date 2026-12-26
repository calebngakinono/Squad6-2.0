# Phase 5 · Training history

Everything a person has done: every finished workout by month and season, the best set of every exercise, and one workout looked back on. This closes Phase 5. The active workout is next.

## Before and after

Before. The list at the end of Profile, a gym workout in two parts, one from Apple Health, and one from before points began:

![The activities on Profile and four past workouts before](training-history/before.jpg)

Now. The history, where one season ends and the one before it begins, the records, and one gym workout in two parts:

![Training history, an older season, records and a past workout](training-history/after.jpg)

A run, a workout only the timer saw, sharing, coming back after a break, no connection, and light:

![Six states of the history and past workouts](training-history/states.jpg)

Simulator captures of the real app on a local backend. The accounts and their workouts are test data.

## The idea

A season is a chapter. Each one opens with its own print, the same art people saw while they were in it, and with what it came to. The months follow, with a small calendar of the days that were trained, and under them the workouts.

A past workout goes back to that day: the season's print, and in front of it the athlete, lit where that workout trained. What was done comes first. Points and measurements explain themselves below it.

## What changed for people

| Situation | Before | Now |
|---|---|---|
| Finding an older workout | The latest on Profile, then one list of all of them | By month and season, with a calendar of the days. The header says how far back you are |
| Getting there | At the end of Profile | From Home, Profile, the season's numbers and the training program |
| A gym workout in a list | "Gym ∙ 53:00" | "Full body", or whatever its sets say was trained, and "5 new bests" |
| Records | One exercise at a time | The best set of every exercise. What is new this season comes first, with how far it has come: "Up 55 lb since July" |
| **"Heaviest" with a long history** | **Only about the last 45 gym workouts counted, so an older best was forgotten** | Every set ever logged |
| A past gym workout | A card, the points, the measurements, then the sets | What was trained and done first. An exercise shows its sets once ("120 lb × 9, 9, 8, 8") and what was a best, and it opens |
| A workout left running for 12 hours | "Expired" | "Left running", and why it wasn't scored |
| From before points began | "No points" | The list says once when points began. Those workouts aren't measured by something that didn't exist |
| Sharing | Two buttons between the numbers | One button in the header, with a preview |
| No connection | One error for everything | What is there stays. What is missing says so and can be tried again |
| Read aloud | The dot between two parts was read as a symbol | A pause |

No database change and no scoring change. Points are the server's. Sets and weights are what the person entered, and the screens say so. How programs are made did not change.

## How it works

- `/history` is new. `use-log.ts` reads this season first and an older one whenever the end of the list comes near. Seasons without workouts are skipped. An answer that arrives after a refresh is dropped.
- `log.ts` makes the list and `records.ts` finds the bests. Both are pure and tested. A best counts as new only when the whole history is known. With gaps, the records say so and nothing is called new.
- The server sends at most 1,000 rows at once. `store.ts` now reads all logged sets once, page by page, and keeps them on the phone. After that it reads only the latest.
- `SeasonScene` is a season's print from edge to edge with words at its foot. `Screen header="picture"` and `pictureHeader` let the native header lie over it and turn solid once the picture has gone by. `PictureStatusBar` does the same for the clock.
- `Facts` is a few numbers and what each of them counts. The program and the past workout share it.
- `spoken` in `packages/shared/src/text.ts` turns the dot between parts into a pause. `T` uses it by itself.
- `activity-card.tsx` and `past-sets.tsx` are gone.

## Reproduce

S6 Dev on a simulator, signed in with finished gym workouts and no workout open, on a local backend ([setup](../mobile-setup.md)). It only reads.

```sh
maestro test apps/mobile/preview/flows/training-history.yaml
```

## Checks

- iPhone 17 simulator, iOS 27.2, 402 × 874, on a local backend · Ten months of varied workouts. Counted, unverified, in review, not counted, left running, imported, and from before points began. Two workouts on one day. A new account, an account with older seasons only, and one with gaps in its history. The first load, an older season and one workout without a connection, and recovering from each. Pull to refresh. Sharing as a picture up to the system sheet, and into the squad chat. Doing a workout again. The flow passes.
- Requests · Without a connection the list tries an older season twice and then waits for a tap.
- Speed · In a development build, 10,000 sets are read from the phone and summed up in about 30 ms.
- Read aloud · The labels of both screens were listed and read through. VoiceOver itself was not used.
- Appearance · Light and dark.
- Other sizes · Drawn at five sizes inside the same simulator. Not run on those devices.

![The history and a gym workout at 360 × 800, 375 × 812, 390 × 844, 393 × 852 and 430 × 932](training-history/sizes.jpg)

- Text sizes · Default and a very large one.

![The history and two past workouts at a very large text size](training-history/large-text.jpg)

**Not checked** · Android, including the see-through header there. VoiceOver, TalkBack and physical devices.

**Known**

- The picture that is shared still has the earlier look. It changes with the workout summary and Social, which use the same card.
- The finish screen after a live workout shares the outcome and points sections, so those changed there too. Its own redesign comes with the active workout.
