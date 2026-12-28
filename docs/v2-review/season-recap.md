# Phase 10 · The season recap

The second part of Phase 10, after [sharing an achievement](achievement-share.md). Somebody's season, or their squad's, to look back on and to show to others.

## Before and after

Before, a season was four numbers on a green card, with a row of switches under it. Every season looked the same, and so did everybody's:

![The recap before, for an athlete and for a squad](season-recap/before.jpg)

Now:

![The season as a range of its weeks, its details, what was earned in it, and the picture to share](season-recap/after.jpg)

Simulator captures of the real app on a local backend. The account, its squad, the workouts and the awards are test data.

## The idea

A season is a place in this app: snow, green hills, the sea, burning trees. Now somebody's own season is a landscape in it. **Every week with a workout is a mountain, as high as that week's workouts, and the sun stands behind the best one.** What is still to come is open land. A title won in the season stands in front as its cup.

So no two recaps look alike, and each one is true: the picture is the season's data. One sentence on the page explains it, and everything it shows is there in words as well.

![Four seasons of one athlete, two of a squad, and two other choices of what goes on the picture](season-recap/pictures.jpg)

## What changed for people

| Situation | Before | Now |
|---|---|---|
| Looking back | Four numbers on a card | The season as a place made of my own weeks, then the numbers |
| My best week | How many workouts it had | Also when it was, and the sun stands behind it |
| What I won | A line of text | The cup in the landscape, and every award of that season, each leading to its page |
| Where I ended up | Two switches for the picture | Both places, each leading to the final standings of that season |
| Which season opens | Always the one under way | For four weeks the one that has just ended, then the one under way |
| Seasons to choose from | All since the app began | Those I was there for |
| The picture for others | The green card | 1,080 × 1,350 pixels in the season's own light |
| Choosing what goes on it | A long list of switches, below the card | Chips right under the picture, which changes at once. A place says exactly what will stand there: "#3 of 46 in Denver" |
| A squad somebody has left | Could say "7/6 members trained" | How many athletes trained, without a sum that can't be right |
| A new account | A card full of zeros | What this place will become, and the way to the training program |

## What the picture may say

Only what somebody chooses, every time:

- Up to three numbers. A fourth takes the place of the one chosen first, so they stay large.
- **Places start switched off**, because they name the city. A season of practice has no places to offer.
- An award that still waits to be opened isn't on the picture and isn't offered. On the page its cup stands in the dark.
- Never a time of day, a training place, a heart rate or anything from Apple Health. A squad's recap has totals only, never who did how much.

## How it works

- `season_recap` and `squad_season_recap` return one column more, `by_week`: the workouts that counted in each week. That needs a small migration, `20261226040000_recap_weeks.sql`. No table, no points and no scoring rule change, and versions of the app that don't know the column keep working.
- `features/recaps/range.ts` works out where the mountains, the sun and the cup stand, and `season-range.tsx` draws them, on the page and on the picture. The mountains are the ones of a workout, so a day and a season belong together. The heights compare somebody's weeks only with each other.
- The land and the sky of each season are new drawings (`design/assets/prints/season.mjs`): nine files, 36 KB together. They are in the [asset manifest](../asset-manifest.md).
- `features/recaps/view.ts` holds the words and the choices. The lists of fields, formats and labels in the shared package are gone, and the package only checks what the server sends.
- `ShareSheet` can have choices under its picture. Then the picture is a little smaller, so both are on the screen.
- While I looked at a recording of it, the sun stood in its final place for a moment before it rose. The moving parts now appear only when their way is known.

## Checks

- iPhone 17 simulator, iOS 27.2, on a local backend.
- With real taps · From the profile to the recap, another season chosen, three chips changed, and the picture handed to the phone's own sheet. The file read back from the phone: "Summer 2026 recap", 1,080 × 1,350 pixels. Then from a place on the page to the right board, city and season.
- The page while it loads, with no workouts yet, without a connection, without a squad, and with a title that waits to be opened. Also when only the awards can't be read, with one single workout, in a season of practice, and with six-digit numbers and very long names.

![Loading, no workouts yet, offline, no squad, and an unopened title](season-recap/states.jpg)

- In light, and at a very large text size.

![In light, and at a very large text size](season-recap/light-and-large.jpg)

- Other sizes · Drawn at five sizes inside the same simulator, not run on those devices.

![At 360 × 800, 375 × 812, 390 × 844, 393 × 852 and 430 × 932](season-recap/sizes.jpg)

- What a screen reader gets, read from the app: "Best week, November 16 to 22, 4 workouts". The landscape itself is silent.
- Database · 22 tests for the two functions, 6 of them new: my weeks and the squad's, a season under way, one that hasn't begun, and a week that belongs to two seasons.

**Not checked** · Android, VoiceOver, TalkBack, a release build and physical devices, and how other apps show the picture.

## Next

The recap is behind the profile and the squad's page. The next change brings it to people: Home says so when a season has ended, and a season can be posted on Social.
