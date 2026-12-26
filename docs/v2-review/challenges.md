# Phase 8 · The week's challenges

The second part of Phase 8, after the [standings](standings.md). The second half of the Squad tab says how much of the week is left, what comes next, and what it pays. Past seasons follow in their own PR.

## Before and after

Before: the squad's picture stayed on top. Under it were a bar towards 250 points, three coins in a row, and a link under every challenge:

![The challenges before](challenges/before.jpg)

Now:

![The challenges](challenges/after.jpg)

Simulator captures of the real app on a local backend. Squad, people and points are test data. The states of a week are the server's own answer with changed numbers.

## The idea

- **A week is a climb.** A mountain for every level, in bronze, silver and gold, each higher than the one before. The light comes down from the summit as far as somebody is, like it does in a workout.
- **It is the same night as the squad's lanterns.** Both pictures stand in the same place. Going from one half of the tab to the other changes the picture, and nothing below it moves.
- **The large words are the time that is left**, and the line under them is the one next step: "1 more counted workout to Bronze".
- **The squad's challenge hangs from the line over it.** A lantern for everybody who was there when the week began, lit once they have done their part. The server counts them and doesn't say who, so the page doesn't either.

![Monday, on the way, Silver, and Gold](challenges/levels.jpg)

## What changed for people

| Situation | Before | Now |
|---|---|---|
| How far am I? | A bar towards 250 points, which nobody could fill because a week pays 180 at most. Under the coins, up to three more bars | The light on the mountains, the next step in one line, and the numbers next to every level |
| Silver is reached | "+40" under Bronze and "+80" under Silver, although only the highest pays | "Earned" stands only next to the 80 |
| Gold | "Distance" | "Run 7 of 15.5 mi, or walk and hike 3.7 of 24.9 mi" |
| Distances | Always kilometers | The athlete's own units. What is done is rounded down and what is left rounded up, so nothing looks finished before it is |
| Joining | Every challenge by itself | One button for everything that is open |
| The next week, for somebody who is in this one | A link under each of this week's challenges | One quiet link at the end of the page |
| Points aren't switched on yet | "Your progress already counts", which was wrong | "Workouts count for challenges once they are" |
| No connection | An error of its own under the squad's | One message and one "Try again" for the whole tab |
| A level is reached while the page is open | Nothing moved | The light comes down the mountain, and the coin turns to metal |

No database change and no scoring change. Levels, progress and points come from the server, as before.

![Open to join, signed up for next week, no squad, and before points are switched on](challenges/states.jpg)

## Decisions

- **Joining stays a decision.** Nobody is signed up without a tap. Caleb chose the button over joining automatically in November.
- **This week comes before the next.** The next week only has the large button for somebody who can't be in this one any more.
- **Only the highest level pays**, so only that one says "earned". Gold can be reached by distance without Bronze or Silver. Then their mountains stay dark, because that is true.
- **As many mountains as the server has levels.** Scoring v2 will count days and take the distance out ([contract](../scoring-v2/frontend-integration.md)). The page draws two levels as well as three.

## How it works

- `features/challenges/climb.tsx` draws the mountains, and `climb-line.ts` decides where they stand, with tests. It has no files of its own: the mountains and the ground come from the workout, the stars from the squad's lake, and the metals from the medals.
- `features/challenges/view.ts` holds what the page says. 19 tests.
- `components/top-words.tsx` is the title and its line on a picture. Joining a squad, starting one and a squad's public page use it too, and look as before.
- The old panel, the ladder of coins and the weekly cap in the shared package are gone.

## Fixed on the way

- **A coin that had just been earned turned into a plain teal disc**, for as long as the page stayed open. iOS keeps an image a stencil once it had a tint, and filled it with the tab bar's color. The coin and its proof don't share a view any more. The post about an earned level never had this problem.

## Checks

- iPhone 17 simulator, iOS 27.2, on a local backend.
- With real taps · Both halves of the tab, joining the next week (two sign-ups in the database), and joining when it has just closed: the reason, and nothing was written.
- Nothing done, on the way, each level, Gold by distance alone, the last day, two levels, one athlete in the squad, no squad, no time zone, slow, a first load that fails, and without a connection.
- In light and at a very large text size.

![In light, and at a very large text size](challenges/light-and-large.jpg)

- Other sizes · Drawn at five sizes inside the same simulator, not run on those devices.

![At 360 × 800, 375 × 812, 390 × 844, 393 × 852 and 430 × 932](challenges/sizes.jpg)

**Not checked** · Android, VoiceOver, TalkBack, a release build and physical devices. Joining the week that is running was only checked up to the server's refusal, because it closes on Tuesday evening.

## For Caleb

- **Staying signed up.** Somebody who trains every week has to join every week, on Monday or Tuesday. "Join every week" would take one switch and a small migration. It would keep the decision with the athlete.
- **A reminder.** Joining is open until Tuesday at 6 PM, and Home doesn't mention it. A line there on Monday and Tuesday would help more people take part.
