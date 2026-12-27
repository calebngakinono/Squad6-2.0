# Phase 9 · The trophy cabinet

The second part of Phase 9. Everything an athlete or a squad has earned now has a page of its own, behind the title of every shelf. [An achievement's page](achievements.md) came first. A month's awards and the announcements follow in their own PRs.

## Before and after

Before: a shelf of prints on three pages. Its title led nowhere, and nothing said what else there is to earn:

![The shelf before, on a profile, a squad's page and a teammate's page](trophy-cabinet/before.jpg)

Now:

![My cabinet, further down in it, my squad's, and a champion's](trophy-cabinet/after.jpg)

Simulator captures of the real app on a local backend. The people, awards and numbers are test data. "34 of 50" is the server's own answer with a changed number.

## The idea

- **Trophies stand on a mantel.** All the cups somebody has won are side by side on one stone shelf, in gold, silver and bronze. Behind each is the landscape of the season it was won in. The seasons are cut off from each other along one slanted line, so a career reads like a film strip.
- **Everything else hangs on a wall.** There is one place for everything that can be earned: nine for workouts, six for weeks in a row, five for a month. What is missing is a first proof in one ink. The next one fills up as you go.
- **A new one waits for you.** A title nobody has opened yet stands there in the dark, a new print is still a proof, and both say "New". They come first on every shelf. Opening one gives it its light or its colors.

![Ways in: my profile, the Squad tab, and the earlier times on an achievement's page](trophy-cabinet/ways-in.jpg)

## What changed for people

| Situation | Before | Now |
|---|---|---|
| Seeing everything I have earned | Swiping along a shelf | One page, by kind |
| What else is there to earn? | Only the next one, on the profile | Everything, as first proofs on the wall |
| My squad's awards | Only on its public page | On the Squad tab too, with the way to its cabinet |
| A squad with no award yet | Nothing | "Next: 50 squad workouts" |
| Something came while I was away | In its place on the shelf, already in color | First on the shelf, marked "New" |
| The same award again | One more print on the shelf | One place, "2 times". The other times are on its page under "Also earned" |
| Somebody else's | The shelf | Their cabinet, with what they earned and nothing about what they didn't |

No database change and no scoring change. What is earned, and when, comes from the server, as before.

## Decisions

- **No empty cups.** Without a title there is no mantel and no stand waiting for one. The app contract asks for that: the server decides when a season gives titles.
- **A month of practice promises nothing.** Monthly awards hang on the wall as something to earn only while the server says that this month gives them. January doesn't until ranked play is switched on for it.
- **Nobody sees what somebody else is missing.** First proofs and progress are only on my own wall and on my squad's.
- **Up to three cups fill the page.** From the fourth on they run past the edge, and the last one in sight is cut off, so the page shows that there are more.
- **A squad's next print has no colors yet.** The server doesn't tell the app how many workouts a squad has (see [an achievement's page](achievements.md#for-caleb)).

![A new athlete, five cups, the same five further along, and somebody with one print](trophy-cabinet/states.jpg)

## How it works

- `app/cabinet/[id].tsx` is the page, `/cabinet/<id>` for an athlete and `?kind=squad` for a squad. `features/achievements/use-wall.ts` reads what it shows. The page starts with what the shelf before it had read already, so the cups are there at once.
- `features/achievements/wall.ts` decides what hangs where, and `components/mantel-line.ts` where every cup, cut and stone goes. Both have tests.
- `components/mantel.tsx` draws the mantel. The stone is a new drawing (`summit:mantel`) that repeats without a seam and takes the season's inks.
- **First proofs are ready-made pictures now**, in one ink for dark pages and one for light ones. A wall can show twenty at once, and drawing them live took one view for every shape. They add 467 KB to the app. `Medal` uses them as well and lost its tinted layers.
- `opened.ts` tells a shelf when something has been opened, so a print has its colors as soon as you come back.
- `lib/remembered.ts` holds what one page has read and the next one starts with. It is emptied when somebody signs out, so the next account on the phone never sees it.
- Gone: `CABINET_SECTIONS` in the shared package, and the tinted proofs of the medals. The dusk behind the words, which the Hall of Fame's cup had for itself, is a component both use (`components/dusk.tsx`).

## Checks

- iPhone 17 simulator, iOS 27.2, on a local backend.
- With real taps · From the profile to the cabinet, a new title, back to it in its light, the next print, a run of weeks earned twice and its earlier time, and the Hall of Fame. From the Squad tab to the squad's cabinet and a new award in it. Five cups scrolled sideways, and one of the last ones opened.
- One, two, three, five and seven cups. No title. One print. Nothing at all. A new athlete, a new squad, a month of practice, the same award three times. Athletes and squads, mine and others'.
- Slow, without a connection, and with the server failing.
- In light and at a very large text size.

![In light, and at a very large text size](trophy-cabinet/light-and-large.jpg)

- Other sizes · Drawn at five sizes inside the same simulator, not run on those devices.

![At 360 × 800, 375 × 812, 390 × 844, 393 × 852 and 430 × 932](trophy-cabinet/sizes.jpg)

- Speed · In the development build on the simulator the page keeps the app's own thread busy for 150 to 290 ms, about as long as the Hall of Fame.

**Not checked** · Android, VoiceOver, TalkBack, a release build and physical devices.
