# Phase 10 · A season on Home and on Social

The third part of Phase 10, after [the season recap](season-recap.md). The recap was behind the profile and the squad's page, and its picture could only leave for other apps. Now Home says when a season is over, and a season can be posted on Social.

## Before and after

![Home on December 4 and the share sheet, before and now](share-season/before-after.jpg)

Simulator captures of the real app on a local backend. The account, its squad, the workouts and the awards are test data. For Home, the app's clock was set to December 4, a few days after fall ended. In the test data its standings are closed already, which really takes two weeks.

## What changed for people

| Situation | Before | Now |
|---|---|---|
| A season of mine is over | Home only said when it was decided who had won, two weeks later | A card with my own weeks as mountains: "Your Fall 2026, 31 workouts in 13 weeks". It is gone once I have looked at it, and after two weeks in any case |
| Showing a season on Social | Not possible | A post with its picture from edge to edge, like a photo |
| Showing the squad's season | A picture for other apps | Everybody in the squad can also post it, with the squad's emblem and name |
| Choosing what goes on it | For the picture | Once, for both ways out |
| From my season to the squad's | Back, to the Squad tab, down the page | A line at the end of my recap, "Your squad's Fall 2026" |
| The ways to share an achievement or a season | Two buttons above each other | Side by side, so every choice stays in sight |

## A season as a post

![An athlete's spring and summer, a winter under way, a squad's fall, and a squad mate's season in the feed](share-season/posts.jpg)

- It is the picture from the recap, drawn again at the width of the screen, so it stays sharp. The athlete's name isn't on it, because it stands right above.
- A tap in the feed opens the post. On my own post, the share sign hands the same picture to other apps.
- One post while a season runs, "so far", and one when it is over. My own and the squad's count apart. A second one says that it was shared already.
- Nothing is posted by itself.

## What a post may say

The phone only sends which season it is and what of it to show. The server builds the card from its own record:

- **How the season looked goes with every post, as heights**: each week compared with the best one. How many workouts a week had isn't on the card, so it can't be read out of it.
- Up to three numbers, the awards, the places and what somebody trained most are there only if they chose them.
- A season of practice has no places. An award that still waits to be opened isn't offered.
- A squad's season has totals only, never who did how much.
- An award that is taken back leaves the card. The post stays.

## On Home

Home announces one thing at a time: a title first, then another new award, then the season that is over, then a season or a month that was decided. A title and a season are the only two that get a whole landscape.

![The card in each season, for somebody who stopped after three weeks, and with a single workout](share-season/home.jpg)

The mountains are somebody's own weeks, so no two cards look alike. Without a workout in the season there is no card, and nothing says that one is missing.

## How it works

- One small migration, `20261227010000_share_season.sql`: the function `share_season_to_social`, an index that allows one post per season, and the rule for an award that is taken back. No table, no points and no scoring rule change.
- These posts have the kind `achievement` with a card of their own. An installed version of the app that doesn't know the card shows the post's words. With a new kind, its whole feed would have failed to load.
- `features/recaps/picture.tsx` draws the picture from the card, for the exported file and for the post. `features/recaps/look-back.tsx` is the card on Home.
- `features/achievements/opened.ts` remembers on this phone what somebody has looked at, awards and seasons alike.

## Checks

- iPhone 17 simulator, iOS 27.2, on a local backend.
- With real taps · The card on Home, its season, and back to a Home without it. Then a season shared with other numbers and a place, with a caption, for the squad only. Its post, the same picture from there, a second post that was refused, the post in the feed, opened and deleted. Then the squad's season from the end of mine.
- In light, and at a very large text size, where the words stand over the picture and keep their size.

![In light, and at a very large text size](share-season/light-and-large.jpg)

- Other sizes · Drawn at five sizes inside the same simulator, not run on those devices.

![At 360 × 800, 375 × 812, 390 × 844, 393 × 852 and 430 × 932](share-season/sizes.jpg)

- Database · 17 new tests: what is on the card and what isn't, my season and the squad's, a fourth number, a place in a season of practice, somebody else's award, an award that is taken back, posting twice, and a season under way next to the same one when it is over.

**Not checked** · Android, VoiceOver, TalkBack, a release build and physical devices.

## Next

The feed itself, a post with its comments, and the composer. Then the squad's chat with reactions of our own, and private messages.
