# Phase 6 · The live workout

A gym workout while it is being done: what to lift, logging it, resting, and what comes after. The page after the finish (summary, points, achievements) is still the old one and is the next step of this phase.

## Before and after

Before. The first set, a rest, and a pause:

![The live workout before](live-workout/before.jpg)

Now. The first set, a rest halfway, the end of a rest, and the last set done:

![The live workout now](live-workout/after.jpg)

A timed set, correcting a logged set, a pause, no connection, the list below, and changing the order:

![Six states of the live workout](live-workout/states.jpg)

Simulator captures of the real app on a local backend. The account and its workouts are test data.

## The idea

The phone lies on the floor or on a bench, and someone out of breath looks at it for a second. So there is one exercise on the screen, its numbers are large enough to read from there, and the one thing to do next is always in the same place at the bottom.

The rest used to be a thin bar. It is now the picture at the top: a range before sunrise, with a mountain for every exercise, as high as it has sets. Each logged set brings the light further down its mountain. The sun comes up while someone rests and stands in the sky when the rest is over. By the last set the whole range is lit, so the picture is the workout and not a decoration next to it.

Every season has its own dawn, in the colors of its landscape:

![The finished range in winter, spring, summer and fall](live-workout/seasons.jpg)

## What changed for people

| Situation | Before | Now |
|---|---|---|
| Reading it from a distance | The workout's clock was the largest thing. Weights and reps were small figures in a table | The weight and the reps, and between sets the rest |
| Changing a weight | Tap a small field and type | − and + under the number, and held down they keep going. A tap on the number still opens the keyboard |
| Knowing what the button does | "Log set" | "Log set 2". A double tap logs one set |
| What it was last time | Below a sentence about why the weight went up | In one line with what to aim for: "6–10 reps ∙ Last time 100 lb × 10, 10, 10, 10" |
| A wrong number in a logged set | Tap the small figure in the table and type | Tap the set and correct it with the same large numbers, then "Save set 1", or "Undo set 1". Going back without saving keeps the correction too |
| **A plank or a carry** | No timer. Time it with something else and type the seconds | "Start set 1" counts five seconds in, times it, buzzes at the aim, and logs what was held |
| The end of a rest | A buzz with the app open, a sound on a locked phone | The sound plays with the app open too, for a phone that lies on a bench. On another screen a banner leads back |
| The screen between sets | Went dark by the phone's own setting | Stays on until ten minutes after the last set |
| Doing another exercise first | Scroll past every exercise and its table | "Up next" below, one tap to do it now. The rest of the plan waits |
| No connection | A small line under the clock that always said something, "Saved" or how many changes wait | Nothing while all is well. Without a connection: "2 changes are saved on this phone and will upload once you're online." |
| Finishing early | "Finish this workout?" with the active time | The question says what it means: "5 of 6 sets are logged. Points need at least six." |
| A new best | Mint, like everything that can be tapped | Gold, here and in the training history |

No database change and no scoring change. What earns points, how a workout is saved and what is sent to the server are as they were. Weights, reps and seconds are what the person entered or timed.

## How it works

- `features/strength/live/` is the screen. `workout.tsx` opens it for a gym workout that is running. Runs, classes and other timer workouts keep their screen, and so does the page after the finish.
- `Sunrise` draws the range from `mountains.ts`, which is pure and tested: how high, how wide and how far lit every mountain is. The artwork comes from [design/assets](../../design/assets/README.md) and is in the [manifest](../asset-manifest.md).
- The picture moves once a second, with the figures, so it costs next to nothing in between.
- `hold.ts` is the timed set, by the clock like the rest: it is right after the phone was locked.
- `goToExercise` in the workout store remembers which exercise someone is on, so it is still there after the app was closed.
- `expo-keep-awake` is now listed in `package.json`. Expo itself brings the same version, so the development build stays as it is. It needs no permission.
- The old dock, its rest bar and the running half of `strength-session.tsx` are gone.

## Reproduce

S6 Dev on a simulator, signed in with a training program that has a plank and no workout open, on a local backend ([setup](../mobile-setup.md)). It discards the workout at the end.

```sh
maestro test apps/mobile/preview/flows/live-workout.yaml
```

## Checks

- iPhone 17 simulator, iOS 27.2, 402 × 874, on a local backend · A whole workout with real rests, and one stopped after five sets. Changing numbers by tapping, holding and typing. Correcting, undoing and adding a set. Doing exercises out of order, swapping one, adding one, removing one and dragging them into another order. A double tap. Pausing during a rest and during a timed set. Going back in the middle of a correction. Home, and back in. No connection, and what waited was sent afterwards. A rest that ended on another screen, and the tap on its banner. A workout without exercises. The clock past one hour. The flow passes.
- Contrast · The large white figures against every sky with the sun fully up, calculated from the drawing at the figures' top and foot. Large type needs 3∶1. A real capture in winter measured 3.78∶1 at the foot.

| Night | Winter | Spring | Summer | Fall |
|---|---|---|---|---|
| 13.8 to 12.0 | 5.4 to 3.3 | 4.6 to 3.0 | 5.4 to 3.1 | 7.6 to 3.9 |

- Speed · In a production build on the simulator, with the Mac's M1. Opening the picture for a rest takes the app 36 ms with six exercises and 44 ms with twelve, once. After that it moves once a second.
- The screen · Kept on inside the workout and let go after leaving it, read from the system in a production build. The ten minutes themselves were not waited for.
- Read aloud · Every button says what it does and which set it means. The rest, the start and the aim of a timed set are announced. VoiceOver itself was not used.
- Appearance · Light and dark. The picture is the same in both.

![The first set, a rest, the list and the finished workout in light](live-workout/light.jpg)

- Reduce Motion · The picture and the figures are at once where they belong.
- Other sizes · Drawn at five sizes inside the same simulator, not run on those devices. The drawn phones have no status bar of their own, so the header sits higher in these pictures than it would on the device.

![A set and a rest at 360 × 800, 375 × 812, 390 × 844, 393 × 852 and 430 × 932](live-workout/sizes.jpg)

- Text sizes · Default and a very large one.

![A set, a rest, the list and a timed set at a very large text size](live-workout/large-text.jpg)

- Pinned buttons on other screens · The fade above them was looked at on the program, an exercise, daily targets, weight and Change password, with the keyboard open and closed.

**Not checked** · Android. VoiceOver, TalkBack and physical devices, and with them the buzz, the sound on a muted phone and the look of the picture in a bright gym.

**Known**

- At 360 points wide and a very large text size, "Undo set 1" and "Save set 1" take two lines.
- Android shows the menu of an exercise as an alert, which has room for three choices. It needs its own menu before Android is released.
- The page after the finish still has the earlier look.
