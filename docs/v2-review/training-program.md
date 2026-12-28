# Phase 5 · Training program

The program as people use it: the session that comes next, the week around it, and every exercise ready to look at or change. The exercise screen, the picker, the library and past workouts follow in their own pull requests.

## Before and after

Before. The third picture has the first exercise removed. Going back (fourth) lost that, and the workout (fifth) started with it:

![The program, the separate editor, an exercise removed, back on the program and the started workout before](training-program/before.jpg)

Now. The same change stays, and Home starts what it shows:

![The next session, Monday's session, an exercise opened, a change, other ways to train and Home after the change](training-program/after.jpg)

Leaving an exercise out because it hurts, always using another one, and undoing both:

![The exercise menu, the picker, the changed program, both changes listed and putting one back](training-program/swaps.jpg)

A rest day, a missed day, done for today, six days a week, bodyweight, and light:

![Six states of the program screen](training-program/states.jpg)

Simulator captures of the real app on a local backend. The account and its eight past workouts are test data.

## The idea

One question decides whether someone trains: what am I doing today? So the program opens on the answer. The athlete from the setup stands there, lit for today's muscles, with the size of the session at their feet. The week above is the way to the other days. Tapping one keeps everything in place and changes only what is different: the lights, the name, the exercises. Nothing needs an "edit mode". An exercise opens where it is, and Start always starts what is on screen.

## What changed for people

| Situation | Before | Now |
|---|---|---|
| Seeing what is next | The session's name twice, "Session 3 of 3" and a plain list | The session, its muscles, exercises, sets and minutes, with the week and its real dates above |
| Another day of the week | A list of sessions further down, without exercises | Tap the day and see all of it. "Start Full body A today" says it is planned for another day |
| Changing something | "See or change" opened a second screen with every set of every exercise | Tap the exercise. Its sets, last time, swap and the rest open in place |
| Leaving after a change | **The change was lost without a word** | It stays with that session, on Home too, until it is done or undone |
| Typing a weight, then Start or Log set | **The old weight was used** until the keypad closed | The number counts as it is typed |
| A first start that was discarded | **"Your first session"**, for someone with eight workouts | The first session is the first one ever finished |
| "This hurts" | Said it would swap, then asked you to choose | The program makes the session again without it. In a session you changed, or during a workout, you choose |
| Why a weight changed | A sentence on every exercise | "Up 5 lb" in the list, the reason once it is open. It goes away when you pick your own weight |
| Your own swaps and left-out exercises | Below everything else, without saying how to undo them | Under "Your program", each with Undo |
| Setup from Home | "Full gym" opened the whole program | Opens the setup |

How programs are made did not change. The generated samples are the same for every exercise, set and number ([program samples](../program-samples.md)), and only two sentences about the day read differently. No database change, no scoring change.

## How it works

- `program-view.tsx` is the program. `session-view.tsx` is one session before it starts, and `/strength-plan` uses it too, for a routine, a past workout again or exercises picked by hand. That screen is no longer an editor for the program.
- `draft.ts` keeps changes by session. They end when a workout starts or the setup changes. A session that was only opened still follows the program, so a swap made for good shows at once.
- `exercise-row.tsx` is an exercise in a list and `set-table.tsx` its sets. The open workout uses the same table.
- `program-week.tsx` shows seven days. With large text, or for a setup from before days were asked, the sessions are a list instead.
- `lines.ts` writes what an exercise says about itself. The app's reason for a weight shows only while that weight is planned.
- `MusclePicture` is the athlete close up, on the muscles of one exercise. It shows only what the exercise library says. A play badge means there is a video.
- `useReveal` in `Screen` brings a part that opened clear of the button. `andList` in the shared package replaces five copies.
- The reorder, picker and exercise sheets open from here, so the branch contains [#232](https://github.com/calebngakinono/Squad6-2.0/pull/232). Without it, Reorder has no Done button and cannot be closed.

## Reproduce

S6 Dev on a simulator, signed in with a full gym program and no workout open, on a local backend ([setup](../mobile-setup.md)).

```sh
maestro test apps/mobile/preview/flows/training-program.yaml
```

It starts a workout and discards it. `training-setup.yaml` now ends on this screen.

## Checks

- iPhone 17 simulator, iOS 27.2, 402 × 874, on a local backend · Every day state above, a program without weekdays, and one where nothing fits. Opening, adding and removing sets, typing a weight and starting with the keypad open, swapping once and always, "This hurts", undoing, reordering. Another muscle group and back, repeating the last workout, saving, opening and deleting a routine, own exercises, an empty workout. Starting from Home and from here. Both flows pass.
- Movement · Recorded and looked at frame by frame. The title, the athlete and the numbers do not move between days.
- Speed · Opening the screen keeps the app busy for about 200 ms in a development build, as long as Settings does. The muscle pictures are drawn as a few shapes each instead of one per muscle.
- Appearance · Light and dark.
- Other sizes · Drawn at five sizes inside the same simulator. Not run on those devices.

![The program at 360 × 800, 375 × 812, 390 × 844, 393 × 852 and 430 × 932](training-program/sizes.jpg)

- Text sizes · Default and a very large one.

![The program, an open exercise, the coming sessions and the end of the page at a very large text size](training-program/large-text.jpg)

**Not checked** · Android, including its back button. VoiceOver, TalkBack and physical devices.

**Known**

- Changes to a session are kept while the app is open, not after it is closed completely.
- In the workout, correcting a set that is already logged still saves when the field is left. That belongs to the active workout, which is its own pull request.
