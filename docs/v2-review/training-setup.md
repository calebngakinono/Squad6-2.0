# Phase 5 · Training setup

"Start your journey": from no program to a program built around your week, and changing it later. The program screen, exercises and history follow in their own pull requests.

## Before and after

Before, ten screens:

![Training method, equipment, experience, goal, days, minutes, split, priorities, limitations and review before](training-setup/before.jpg)

Now, seven:

![Training method, experience, goal, week, focus, go easy on and the finished program](training-setup/after.jpg)

Changing it later. Every answer is one tap away, with the week it makes below:

![Change your program, choosing bodyweight, its equipment, and the new week](training-setup/change.jpg)

Simulator captures of the real app on a local backend with a test account.

## The idea

The setup continues the walk that onboarding started, through the same landscape and with the same way of answering. The last three steps have an athlete standing next to the questions. The athlete stays on the same spot while the words change: first to show what you want to focus on, then which joints to spare, then what your first session trains. That makes the program something you can see before you start it.

## What changed for people

| Situation | Before | Now |
|---|---|---|
| Choosing how to train | "Full gym" or "Bodyweight", then a second question where "Full gym" was an answer again | One question with three answers: full gym, dumbbells and a bench, bodyweight |
| Days and session length | Two screens | One, with the week side by side as on a calendar |
| How to split the week | A question about training theory, before seeing any of it | Your week is made with the recommended split. The other one is a tap away, next to the days it changes |
| Focus and joints | Two plain lists | The same lists, and a body you can tap |
| Leaving a question empty | Pick "No preference" or "Nothing" | The button says it: "No preference", "Nothing to go easy on", "No equipment" |
| The finished program | The answers and a numbered list of session names | Each session on the day it falls on, with its first exercises, its length and the muscles it trains |
| Too few minutes for the level | Planned longer without a word: 30 minutes picked, up to 80 planned | Each session shows what it really takes, and a line says why it is longer |
| Fixing one answer | Back through every question after it | Tap the answer, change it, and you are back at your program |
| Changing one later | All the questions again | Opens on your answers. Leaving with something changed asks first |
| Changing the goal or the minutes later | The program started again at session 1 | It keeps its place, as long as the sessions stay the same |

The answers, what is saved and how programs are made did not change. The same answers make the same program, by the same rules ([training programming](../training-programming.md)). `program.ts` only gained the line about long sessions. No database change.

**For Caleb to decide** · Every level has a minimum number of exercises (four for beginners, six for the others), and it holds even when the minutes are too few. With 30 minutes picked, two thirds of intermediate sessions and nearly all advanced ones run 10 minutes or more over, and with 45 minutes about half of the advanced ones do. From 60 minutes it is rare. The rule came from the original brief, so it stays until you say otherwise. The alternative is that the minutes win and a short session has fewer exercises.

## How it works

- `setup.ts` holds the questions, their order and every rule about them, and is unit-tested. `setup-flow.tsx` moves between them. `setup-steps.tsx` draws them.
- `Stage` moved out of the onboarding screen into `features/onboarding/stage.tsx`, so both use one frame. Steps that share a `scene` change in place.
- `Athlete` lights the parts a plan trains: full mint for what an exercise is for, dimmer for what helps. It shows only what the exercise library says. Screen readers skip it, because the list next to it says the same.
- The body is adapted from the outlines of [react-native-body-highlighter](https://github.com/HichamELBSI/react-native-body-highlighter) (MIT, © 2022 ELABBASSI Hicham), copied into `athlete/paths.ts` with its license. It is half a woman seen from the front and half a man seen from the back, without a face, so it is nobody in particular. No new dependency.
- `comingSessions` in `schedule.ts` gives each session its real day. A missed day never skips a session.
- `ChoiceGroup across` sets short answers side by side. With large text it becomes a list with full names again, and the athlete steps out of the way.
- Sessions used to carry a fixed description ("Squat, press, row"), which was wrong for some programs. It is now read from the exercises.

## Reproduce

S6 Dev on a simulator, signed in without a training program, on a local backend ([setup](../mobile-setup.md)).

```sh
maestro test apps/mobile/preview/flows/training-setup.yaml
```

## Checks

- iPhone 17 simulator, iOS 27.2, 402 × 874, on a local backend · Every step for the gym and for bodyweight. Tapping the body. Two focus areas at most. The other split and back. Changing one answer before starting and later. Undoing a change with Back. Leaving with and without changes. "Train something else". The flow above passes from Home to the saved program.
- Movement · Recorded and looked at frame by frame. The athlete does not move between the three steps, and the lights fade.
- Appearance · Light and dark. The setup stays navy in both.
- Other sizes · Drawn at 360 × 800, 375 × 667 and 430 × 932 inside the same simulator. Not run on those devices.

![Equipment, week, focus and program at 360 × 800, then at 375 × 667](training-setup/sizes.jpg)

- Text sizes · Default and a very large one. Everything can be read and reached by scrolling.

![Six steps at a very large text size](training-setup/large-text.jpg)

**Not checked** · Android, including its back button. VoiceOver, TalkBack and physical devices.

**Known**

- The rows under "Change your program" sit close to the edge of their card. That comes from the shared list row, which is 8 points inside every card in the app, and is fixed separately.
- The program screen after "Start my program" is redesigned in the next pull request ([review](training-program.md)).
