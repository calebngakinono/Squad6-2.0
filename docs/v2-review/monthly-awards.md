# Phase 9 · A month's awards, and what Home announces

The third part of Phase 9. Every month has a page with whoever won its awards, and Home says when something was won or decided. [An achievement's page](achievements.md) and [the trophy cabinet](trophy-cabinet.md) came first.

## Before and after

Before: the server gives eight awards for a month, and nothing in the app showed who else had won them. A new award or title waited in the profile until somebody happened to look there:

![Home and the standings of November before](monthly-awards/before.jpg)

Now:

![November's awards, further down the page, what there is to win in December, and a new title on Home](monthly-awards/after.jpg)

Simulator captures of the real app on a local backend. The people, awards and numbers are test data.

## The idea

- **The moon rises over whoever won.** The squad and the athlete of the month stand side by side on the stone of the trophy cabinet, equally high, because neither is a place on a board. Behind them is the night of their season, the same one as on the month's standings.
- **The month under way shows what there is to win.** Its awards hang there as first proofs, each with what it takes. They get their colors when somebody has won them.
- **Home announces one thing at a time.** A title comes first, in front of the whole landscape of its season, with the cup still in the dark. Then other new awards, then a season or a month that has been decided. Looking at it is enough to make it go away.

![A new title, the same one opened, then the next award, then the season's champions](monthly-awards/news.jpg)

## What changed for people

| Situation | Before | Now |
|---|---|---|
| Who won November? | Nowhere to see | One page for a city or a country, with all six awards and their winners |
| What can I win this month? | Only in the trophy cabinet, one print at a time | All eight on one page, with what each takes and the day they are given |
| I won something while I was away | A notification, if they are on | It waits on Home until it is opened |
| My squad won the season | A notification, if they are on | Its cup on Home, for everybody in the squad |
| A season or a month was decided | Nothing | "Fall 2026 is decided", with the way to the champions |
| How did my squad do? | On each award's page | "In your squad": who had a Perfect Month, and whether all of it stayed unbroken |
| Earlier months | Nowhere to see | Up to a year back, each with its two main winners |
| Two squads share an award | Said on the award's page | Both stand in front |

The page is behind the medal at the top of a month's standings, and behind every monthly award. The Hall of Fame leads to it too.

No database change and no scoring change. Who wins, and when, is the server's decision, as before.

## Decisions

- **Two in front, not six.** The other four are rows with their prints. Six large pictures would have been a long page that repeats the trophy cabinet. With a shared award there are three in front, never more.
- **A month of practice has no awards**, and the page says so. Nothing leads there from the standings of such a month, and Home announces nothing. This is what the [app contract](../scoring-v2/frontend-integration.md) asks for.
- **Whoever hides their achievements isn't named.** If that leaves a month empty, the page says that no award was given or that its winner keeps it private. It can't know which.
- **An announcement lasts two weeks at most**, like a new print. It is remembered on the phone, so a second phone shows it again.
- **The medal and the cup share one button** at the top of the standings: a month leads to its awards and a season to its champions. Both are at the end of the page as well.

![A shared award, the first month ever, somebody without a city, and a month of practice](monthly-awards/states.jpg)

## How it works

- `app/monthly-awards.tsx` is the page. `/monthly-awards?month=2026-11&scope=country` opens a month in my country, and `place=city:5419384` one in another city, which is where somebody else's award leads.
- `features/achievements/month.ts` decides who stands in front, what comes below and what an empty month says. `features/home/news.ts` picks the one thing to announce. Both have tests.
- `components/moonrise.tsx` draws the winners. It shares the sky, the moon and the land with the standings: what was inside `Summit` is `SeasonPlace` now, and both use it.
- `components/cup-card.tsx` is the card on Home. It uses the landscape, the stone and the dark cup that were there already. Very large text gets the whole width, above the picture.
- Home reads two more things, and doesn't mention it when they can't be read.
- New artwork: one sign, the medal. The awards' winners come straight from the tables, which everybody signed in may read already.

## Checks

- iPhone 17 simulator, iOS 27.2, on a local backend.
- With real taps · On Home a new title, back, the next award, back, the season's champions, back to a quiet Home. From November's standings to its awards, a winner's award and back, October, the country, December, one of its awards and back to the standings.
- A shared award among squads and among athletes, one winner, nobody, the first month ever, a month that is still being checked, a month of practice, a server that doesn't say, no city, long names, my own squad and me in front.
- Slow, without a connection, and with the server failing. With Reduce Motion everything stands there at once.
- In light and at a very large text size, the card on Home also at the largest one.

![In light, and at a very large text size](monthly-awards/light-and-large.jpg)

- Other sizes · Drawn at five sizes inside the same simulator, not run on those devices.

![At 360 × 800, 375 × 812, 390 × 844, 393 × 852 and 430 × 932](monthly-awards/sizes.jpg)

**Not checked** · Android, VoiceOver, TalkBack, a release build and physical devices.

## For Caleb

- **The eight awards were my choice**, because the list in the first brief was lost. This page now shows them to everybody, so it is a good moment to confirm or change them.
- **From January on there are no awards** until ranked play is switched on for a month before it starts. Not even Perfect Month and Unbroken Squad, which nobody wins against anybody. If you want these two to go on during practice, that is a small change on the server.
