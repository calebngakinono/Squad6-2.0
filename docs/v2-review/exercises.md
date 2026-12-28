# Phase 5 · Exercises

One exercise, and the ways to find and choose one: the exercise screen, the picker for adding and swapping, the library, and the reorder sheet. Past workouts follow in their own pull request.

## Before and after

Before. An exercise with a clip while it loads, one of the 69 without a clip, the end of the page, the library and a swap:

![Bench press loading, push-up without a video, mistakes and alternatives, the library and swapping before](exercises/before.jpg)

Now:

![Bench press with its clip, push-up with the muscles it trains, the numbers, the library and a swap](exercises/after.jpg)

Steps cleared on a ladder, reading one workout off the chart, a clip that didn't load, a search with a muscle chosen, picking several, and light:

![Six states of the exercise screens](exercises/states.jpg)

Simulator captures of the real app on a local backend. The account and its past workouts are test data. The first picture shows two past workouts that were added for it and removed again.

## The idea

People open an exercise with one of three questions. How do I do it? What did I do last time? What can I do instead? The screen answers them in that order, and the answer to the last one can go straight into the workout.

The top is never empty. The athlete from the program stands there, close up on the muscles the exercise trains. Where there is a clip, it fades in over the athlete once it has loaded. So a slow connection, a missing clip and the 69 exercises without one all look finished.

## What changed for people

| Situation | Before | Now |
|---|---|---|
| An exercise without a clip (69 of 108) | "No demo video for this one yet." in an empty frame | The muscles it trains, close up |
| A clip | In a frame of its own, tap to pause. It played under Reduce Motion too | Edge to edge, tap to pause, and "Slow motion" for half speed. Under Reduce Motion it waits for a tap |
| A clip that doesn't load | "The video couldn't load." in the empty frame | The athlete stays, with "Try again" |
| **Romanian deadlift, with a barbell** | **The clip showed someone with dumbbells** | The clip is on the dumbbell version. The other 38 were looked at too and match |
| Finding an exercise | "push up", "rdl", "abs" and "legs" found nothing | Hyphens, plurals, word order, other names and gym shorthand all work. Nothing found for the chosen muscle says what there is for others |
| The library | One long list | What you did lately first with its numbers, then yours, then by muscle |
| Swapping | "Swap exercise" and "Always use another exercise" were two menu entries | One sheet: just this time, or from now on |
| **"Always" with an exercise of your own** | **Looked done, but wasn't kept** | "From now on" offers only what the program can use, and says why |
| Something similar to an exercise | Could be opened. Using it meant going back and starting a swap | "Swap in for Bench press", from the program and during a workout |
| Progress | Bars of nearly the same height | A line by date, so a break looks like one. Tap it to read a workout |
| Last time, with two weights | "60 kg × 8, 8, 10", also when the last set was at 55 kg | "60 kg × 8, 8 ∙ 55 kg × 10" |
| Bodyweight ladders | Not on the screen | The whole ladder, with the steps you have cleared and what a step needs |
| Pull-up bar, rings, a vest | Left blank on the exercise screen | Named everywhere |

How programs are made did not change: the generated samples are the same. No database change, no scoring change. Numbers under "Your numbers" are what the person entered, and the screen says so.

## How it works

- `exercise-hero.tsx` is the top of an exercise. Each source of a clip gets a player of its own: our small copy, then the original, then "Try again" after an error or 12 seconds.
- `search.ts` finds exercises and `library-sections.ts` decides what the list shows in which order. Both are pure and tested.
- `exercise-line.tsx` is one exercise in a list. In a list to choose from, its picture opens the exercise and the rest of the line picks it.
- `/exercise` and `/exercise-picker` take the same `target` and `swap`. `chooseExercise` in `actions.ts` is still the only place that puts an exercise into a plan.
- `ladder-view.tsx` ticks a step with the same rule the program uses to move someone up (`cleared` in `ladder.ts`).
- `MuscleCloseUp` is the athlete in the shape of a video. `SheetClose` brings its own ground over a picture on systems that don't put one behind header buttons.
- `exercise-demo.tsx` is gone.

## Reproduce

S6 Dev on a simulator, signed in with a full gym program, an unchanged next session and no workout open, on a local backend ([setup](../mobile-setup.md)).

```sh
maestro test apps/mobile/preview/flows/exercises.yaml
```

It swaps an exercise and undoes that.

## Checks

- iPhone 17 simulator, iOS 27.2, 402 × 874, on a local backend · Exercises with and without a clip, your own, done never, once and often, timed, on a ladder. A clip loading, playing, paused, slow, failing and under Reduce Motion. Swapping from the exercise, from the menu, once and from now on, for the remaining sets of an exercise half done, and after "This hurts". Adding during a workout, picking several, making your own. The library with a muscle, without equipment, with nothing found. Reordering. The flow passes.
- The clips · Frames of all 39 were compared with the name, equipment and movement of their exercise.
- Speed · In a development build, opening an exercise keeps the app busy for about 0.15 s without a clip and 0.3 s with one.
- Appearance · Light and dark.
- Other sizes · Drawn at five sizes inside the same simulator. Not run on those devices. In the first picture the clip is still loading.

![An exercise and the library at 360 × 800, 375 × 812, 390 × 844, 393 × 852 and 430 × 932](exercises/sizes.jpg)

- Text sizes · Default and a very large one.

![An exercise, its numbers, the library and the reorder sheet at a very large text size](exercises/large-text.jpg)

**Not checked** · Android, including the see-through header there. Older iOS, where "Close" brings its own ground. VoiceOver, TalkBack and physical devices.

**Known**

- The moved clip has a new file name. Until the clips are uploaded again ([steps](../deployment.md#exercise-videos)), the app plays that one from wger.de, as it does for any missing copy.
- 69 exercises still have no clip. YMove is chosen and on hold ([media](../exercise-media.md)). Another provider changes `videos.ts` and its data, not these screens.
