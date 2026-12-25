# Phase 4 · Onboarding

Everything between opening the app for the first time and standing in it with a plan, an account and a squad to build.

## Before and after

Before:

![The welcome, days a week, the gap, obstacles, how it works and privacy screens before](onboarding/first-before.jpg)

Now:

![The same six screens over the winter landscape](onboarding/first-after.jpg)

Before:

![Squad, plan, Apple Health, Nutrition and closing screens before](onboarding/second-before.jpg)

Now:

![The same five screens, with the sun up once the plan is ready](onboarding/second-after.jpg)

The welcome and the first question in each season's print. The walk always starts in the dark and ends at the sun.

![Welcome and first question in winter, spring, summer and fall](onboarding/seasons.jpg)

Simulator captures of the real app on a local backend. The name and answers are test data.

## The idea

One walk through this season's landscape. The welcome shows the sun. "Get started" takes you back to the dark foothills, every answer moves you along the ridge, and the sun is up when your plan is ready. The picture moves only when the person does. The words stand at the foot of the screen, where a thumb reaches, and the picture has the height they leave.

## What changed for people

| Situation | Before | Now |
|---|---|---|
| The welcome | A title and an oval running track | The season's mountains, five teammates arriving one by one, and the last place marked "You" |
| A question with one answer | Pick, and it moves on. Until then a greyed-out Continue button sat below | Pick, and it moves on. The button is only there when you come back to an answer |
| Days a week | Eight separate boxes | One bar of seven that fills to the day you tap, and "None" |
| The gap between today and the goal | A number | The number, and the year it comes from: one mark per workout, by season, grey for what you do now and mint for what is missing |
| How Squad Six works | Five explanations at once, below the edge of the screen | Five titles, one explained at a time |
| Your name | A field | A field beside the place your squad will see, with your initials as you type |
| Your city | Results in separate boxes behind the button | A list under the field. Tapping a city moves on |
| The plan | Four lines of text | Your days, your squad's six places and the season drawn beside them |
| Another watch or tracker | The text asked to allow Apple Health, with no button to do it | "Allow Apple Health" on that step too |
| Apple Health does not open | Nothing happened | "Apple Health didn't open. Try again." |
| After Apple's sheet | "Apple Health is connected", also after Don't Allow | "Apple Health is set up. Squad Six reads only what you allowed." iOS does not tell apps about a refusal |
| A goal of one a week | "1 workouts a week" | "1 workout a week" |

The questions, their order, the branches, what is required and what is saved did not change. They come from the server (`onboarding_flows`, version 8). No database change.

## How it works

- `Stage` in `src/features/onboarding/stage.tsx` is the one frame for loading, a failed load and every step, so the picture stays while the words change.
- `Landscape` draws the print twice as wide as it is tall and slides it. `walkedTo` in `view.ts` says how far along a step is. With Reduce Motion on, it changes place without sliding.
- The answers use the app's shared list, `ChoiceGroup` with `Choice`: one surface with hairlines instead of a box per answer. Nutrition setup, strength setup, quick add and quiet hours use it too, so they changed with it.
- The year drawing uses the person's own two answers and nothing else. Thirteen weeks a season, four seasons, so its missing marks add up to the number in the text.
- The five marks on the welcome have no names, faces or numbers, so nobody takes them for a real squad.
- The launch screen's ground is now the app's navy. This shows after the next native build.

## Reproduce

S6 Dev on a simulator, signed out with no saved answers, on a local backend ([setup](../mobile-setup.md)). It creates an account with a new address each time.

```sh
maestro test apps/mobile/preview/flows/onboarding.yaml
```

## Checks

- iPhone 17 simulator, iOS 27.2, 402 × 874, on a local backend · All 23 steps, one by one. The whole journey with new accounts, from the welcome to "Start a squad" with the city filled in. Back, and changing an answer. Both branches after "What have you tried before?". An invite link, which already picks "I have an invite code". Closing the app halfway and carrying on, before and after the account exists. "You're already there" for someone who meets their goal, a goal of one, none now, and a very long name.
- Apple Health · Apple's real sheet, allowing both kinds of data, then carrying on. A sheet that never opens.
- Loading and no connection · Checked with the server's answer replaced. The picture stays, and a spinner shows only after a second.
- Movement · Recorded and looked at frame by frame: opening the app, "Get started", moving on, picking a city, and the year filling in. Nothing bounces. With Reduce Motion, screens change without sliding.
- Appearance · Light and dark. Onboarding stays navy in both. The four other screens with the new answer list were checked in both as well.
- Other sizes · Drawn at 360 × 800, 375 × 667 and 430 × 932 inside the same simulator. Not run on those devices.

![Welcome, gap and plan at 360 × 800, then at 375 × 667](onboarding/sizes.jpg)

- Text sizes · Default and a very large one. Everything can be read and reached by scrolling.

![Six screens at a very large text size](onboarding/large-text.jpg)

**Not checked** · Real Apple and Google accounts. A release build, so the time between the launch screen and the welcome is not measured. Android, VoiceOver, TalkBack and physical devices.

**Known**

- The Apple Health step says "Tap Turn On All". On iOS 27 that button is called "Select All 2 Topics", and Apple then asks how far back to share. The words come from the database and change in [#234](https://github.com/calebngakinono/Squad6-2.0/pull/234).
- The first time the keyboard opens after the simulator starts, the name step waits for it for a few seconds. It did before this change too.
- Everyone sees 20 or 21 screens, as before. Fewer would be a product decision.
