# Phase 8 · Past seasons and champions

The third and last part of Phase 8, after the [standings](standings.md) and the [challenges](challenges.md). The Hall of Fame shows who won, season by season. Home's short standings now look like the boards they lead to.

## Before and after

Before: two cards for every season, and a champion looked like everybody else:

![The Hall of Fame before](past-seasons/before.jpg)

Now:

![The Hall of Fame](past-seasons/after.jpg)

Simulator captures of the real app on a local backend. The town, its squads, people, points and titles are test data. The special cases are the server's own answers with changed values.

## The idea

- **A champion's cup stands in the season it was won in**, on a rock in front of that season's approved landscape. Squads and athletes, a city and a country each have a cup of their own.
- **The light reaches it once.** It comes over the cup from the side the sun is on. Where nobody has won yet, the cup stays dark.
- **Every season before it is a print**, with its first three beside it.
- **Your own place is always there**, in teal, even if you came twelfth.
- **It opens on the board you came from.** The title, the place and the two boards are those of the Standings tab.

![The light reaches the cup](past-seasons/light.jpg)

## What changed for people

| Situation | Before | Now |
|---|---|---|
| Who won? | "Squad · Champion" in small print, in a row like all others | The champion comes first, with the cup, the season and the points |
| Somebody has won before | Not mentioned | "Champions of Fall 2026, your second title" |
| I wasn't in the first three | Not in the Hall of Fame | My place stands with theirs |
| The rest of a season's table | No way there | One tap, from the season's name or its print |
| Nobody has won here yet | An empty page | The cup in the dark, and when it is decided |
| The season under way has no titles | "Each season's top three are added here", as if it had | Says that it has none, and never promises one |
| A season is over, but still being checked | Nothing | "Soon decided", with the day |
| The champion hides their achievements | The season began with second place | "Its champion isn’t shown here." |
| No city | A note above an empty page | "Where is home?", with the way to Settings |

![Nobody has won, practice, a season being checked, and no city](past-seasons/states.jpg)

**On Home**, the squad's place and yours are two lines of the board now. Each one says what it takes to pass the next one, by name. Before, only one of them did, and the next one had no name.

![Home before, now, before there is a place, and with a squad from another city](past-seasons/home.jpg)

No database change and no scoring change. Titles, places and points come from the server, as before.

## Decisions

- **The light is the only thing that moves**, and only for the first cup of a visit. A cup you switch to already stands in it.
- **Titles belong to the city you live in, final standings to the city you had then.** That is how the server keeps them. For somebody who has moved they are two different tables, so the page then shows neither their old place nor the way to it under these champions.
- **No "Events".** The brief lists them for this phase, but the server has none, and the [app contract](../scoring-v2/frontend-integration.md) asks us not to announce anything that doesn't exist. What the page says about dates is the real calendar: the days that are left, the last day, and the day the champions are named.

## How it works

- `components/cup-stand.tsx` draws the landscape, the rock and the cup. `cup-stand-line.ts` decides where they stand, with tests: at every width the sun is in the same place, and the cup never covers it.
- `features/standings/hall.ts` holds what the page says, with tests. `use-hall.ts` reads both places at once, so changing between them doesn't wait. Then it looks up your own place in the last eight seasons, and the page waits 1.2 seconds for that at most.
- The cups are those of the trophies, in gold and in the ink of the night. Only the rock is new. Both are in the gallery and the [manifest](../asset-manifest.md).
- `RankSummary`, the two large numbers on Home, is gone.

## Fixed on the way

- **The Standings tab called another city's table by today's city.** Whoever moved from Boise to Denver saw Boise's last season under the title "Denver". A board now has the name of the city it was ranked in.
- **On Home, the clock turned dark** while the dark landscape was still behind it, in light mode.
- **At very large text, the links between sections** stuck to the line above them, on every page that has them.

## Checks

- iPhone 17 simulator, iOS 27.2, on a local backend with a town of 81 people and 16 squads.
- With real taps · From the standings and back, squads and athletes, both places, a champion's page, the final standings of a past season, the next title, and both lines on Home.
- Nobody, practice, being checked, no titles, no city, a hidden champion, a shared title, long names, a third title, and somebody who has moved.
- Slow, without a connection, and with one part of the page failing. The rest of the page stays.
- With Reduce Motion the cup is gold at once.
- In light and at a very large text size.

![In light, and at a very large text size](past-seasons/light-and-large.jpg)

- Other sizes · Drawn at five sizes inside the same simulator, not run on those devices.

![At 360 × 800, 375 × 812, 390 × 844, 393 × 852 and 430 × 932](past-seasons/sizes.jpg)

**Not checked** · Android, VoiceOver, TalkBack, a release build and physical devices.

## For Caleb

- **Titles wait for you.** Every coming month and season is for practice until ranked play is switched on, before it starts. The next ones are January, on the 1st, and Spring ’27, on March 1. Until then the Hall of Fame says that there are none.
- **One request less per season.** The page asks for every season's final board to find your own place. One server function with all your places could answer that at once. It would need a small migration, and nothing is slow today.
