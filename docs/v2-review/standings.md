# Phase 8 · The standings

The first part of Phase 8. The Standings tab answers three questions in this order: who leads, where am I, and what does it take. The challenges and the past seasons follow in their own PRs.

## Before and after

Before: two rows of filters, a green box, three metal blocks, and tables in cards:

![The standings before](standings/before.jpg)

Now:

![The standings](standings/after.jpg)

Simulator captures of the real app on a local backend. The town, its squads, people and points are test data.

## The idea

- **The top three stand on a summit.** Three ledges of one dark rock, in the landscape of the season the points were earned in. The ledges differ in height, not in width, and equal places stand equally high.
- **The light says what kind of board it is.** The sun for a season, the moon for a month, the stars for all time. It comes up behind first place once, when the board has been read.
- **The title is the choice.** "Winter ’27" and "Denver" open their lists. The two rows of filters are gone.
- **You stand between the two next to you.** Your place is the largest number on the page. Under it is the way to the next one: who is behind you, who is ahead, and what it takes to pass them.

![A month, a month with two firsts, all time, and a season that is over](standings/boards.jpg)

## What changed for people

| Situation | Before | Now |
|---|---|---|
| Two squads with the same points | One of them **disappeared** from the podium | Both stand equally high, with the same number |
| A full squad without points in a month | "4 more athletes to be ranked", which was wrong | "No points in November 2026" |
| Nobody is ranked yet | An empty podium | "Every place is still open", and what it takes to lead |
| No connection | "Set your city", as if none was set | Says that there is no connection, with "Try again" |
| Hidden from the rankings, or a squad with three athletes | No reason, or only a fraction like 3/4 | The reason, and what would change it |
| A season for practice | Looked like any other | "Practice until Feb 28", no countdown and no promise of a title |
| A season that has just ended | "Final results" at the end of the page | "Provisional until Mar 15" under its name |
| My place on a long board | At the end of the first ten rows | On top, and again in the table with the two above and below it |
| My neighbors | Only a name | A tap opens their page |

No database change and no scoring change. Places, equal places, movement and gaps come from the server, as before.

![Practice, before anybody is ranked, too few athletes, hidden, points paused, and no city](standings/states.jpg)

## Decisions

- **No gold, silver or bronze blocks.** Metal is only the ink of the numbers. The pictures of the three are what people came for.
- **Practice says so.** The [app contract](../scoring-v2/frontend-integration.md) asks for the word, and that no title is promised. A practice period never becomes official later, so the note at the end of the page says that too. No season is switched to official in this PR.
- **Large words don't fit on the ledges.** At a very large text size the names on them stop growing, and the table starts with first place again.
- **The Hall of Fame is still the old page.** It is the third part of this phase.

## How it works

- `components/summit.tsx` draws the summit and `summit-line.ts` decides who stands where, with tests. The artwork is in `design/assets/prints/summit.mjs` and in the gallery.
- `features/standings/view.ts` holds what the page says: the board to open, the status, why somebody has no place, and the race between neighbors. 32 tests.
- `features/standings/use-board.ts` reads one board at a time and keeps the last one on the screen until the next is there. "Load more" goes on 100 rows at a time.
- Old readers and schemas that only the podium used are gone from the app and the shared package. The server functions stay for builds that are already installed.

## Fixed on other pages, too

- **Pulling down a page that opens with a picture** showed no sign that it was being read again, because the system's spinner lay behind the picture. In light mode, white paper came up under a white clock. Home, Squad, the training history and the standings now have their own.
- **A page kept an old answer when the new one was empty**, for example somebody's old city. It only does that now when the server didn't answer.
- **In light mode the header turned white** while it still stood on the dark picture.

## Checks

- iPhone 17 simulator, iOS 27.2, on a local backend with a town of 81 people and 16 squads.
- With real taps · Both lists, squads and athletes, a ledge, my place, a neighbor, the Hall of Fame, "Show all", "Load more", "Show fewer", and pulling down.
- Two firsts, only two ranked, leading, too few athletes, hidden, no city, points paused, just ended, no titles, practice, an empty town, slow, and without a connection.
- With Reduce Motion everything stands where it belongs at once.
- In light and at a very large text size.

![In light, and at a very large text size](standings/light-and-large.jpg)

- Other sizes · Drawn at five sizes inside the same simulator, not run on those devices.

![At 360 × 800, 375 × 812, 390 × 844, 393 × 852 and 430 × 932](standings/sizes.jpg)

**Not checked** · Android, VoiceOver, TalkBack, a release build and physical devices.

## For Caleb

- **Every coming month and season counts as practice until you switch ranked play on.** That has to happen before it starts and can't be changed afterwards. The next ones are January, on the 1st, and Spring ’27, on March 1. What was already running with points when the switches arrived has stayed official.
- **The tab could be called "Compete"** once the challenges are here as well. That belongs to the open question about the five tabs.
