# Phase 10 · Sharing an achievement

The first part of Phase 10. A badge, a month's award or a title can leave its page: as a picture for other apps, and as a post on Social. It follows [sharing a workout](workout-share.md) and [the page of an achievement](achievements.md).

## Before and after

Before, an achievement stayed on its page. There was no way to show it to anybody:

![A title and a badge before, without a way to share them](achievement-share/before.jpg)

Now:

![The way out at the top of the page, the picture, the composer and the post](achievement-share/after.jpg)

Simulator captures of the real app on a local backend. The account, its squad and its awards are test data.

## The idea

Every achievement already has its own print. So the picture that leaves the app is that print, out to all four edges, and on the dark ground at its foot stand its name, whose it is, and when it was earned. A title stands in the season it was won in, a month's award under its moon. Nothing on it is a card, a badge in a circle or a number without meaning.

![Fifteen of them: titles, months, milestones and runs of weeks, for athletes and for a squad](achievement-share/posters.jpg)

## What changed for people

| Situation | Before | Now |
|---|---|---|
| Showing an achievement to a friend | A screenshot | A picture of 1,080 × 1,350 pixels, with a proper file name |
| Showing it on Social | Not possible | A post with its print from edge to edge, like a photo |
| What the squad won | Not possible | Everybody in the squad can share it. The squad's shield and name are on it |
| Opening it from a post | Not possible | A tap on the picture opens the achievement's page |
| After posting a workout or an achievement | Back to where it was, with nothing said | The finished post opens, so it is clear that it worked, and it can be deleted right there |
| The share sign under my own posts | Stood away from the margin | Lines up with the menu above it |

Sharing is a choice every time. Nothing is posted by itself, also not for people who hide their achievements: they can still post one on purpose.

![Sharing it again from its post, a second post refused, no connection, and a very long squad name](achievement-share/states.jpg)

## What a post may say

The phone only sends which achievement it is. The server checks that it belongs to the person or to the squad they are in, and writes the post's card itself: its name, its artwork, when and where it was earned, and a founding athlete's number. **The points and numbers behind it are not on the card.** They stay on the achievement's own page, where hiding achievements still counts.

- Each achievement can be posted once per person. After deleting the post it can be posted again.
- If an award is ever taken back, its posts are deleted with it.
- An older version of the app shows such a post with its words only.

This needs a small migration, `20261226030000_share_achievements.sql`: two columns, one function and one trigger. Nothing that exists changes, and there is no scoring change.

## How it works

- `openShareAchievement` hands the achievement over in memory and opens `app/share-achievement.tsx`. No link can put an invented title on a picture. `components/share-sheet.tsx` is the frame it shares with the workout's page.
- `features/achievements/poster.tsx` is the picture, on the same `Poster` as a workout and an invitation. `Bleed` in `components/print.tsx` is a print out to all four edges, drawn live, so it is sharp at every size and costs no extra pictures in the app.
- `features/social/posted-achievement.tsx` is an achievement in a post, in the feed and in the composer.
- `features/social/compose.ts` opens the composer. What is shared used to travel in the composer's address, now it is handed over like everywhere else. A part of the composer that nothing in the app could open is gone.
- In the drawings a print's number is a part of its own now (`design/assets/kit/ink.mjs`). The poster leaves it out, because the name says it already. All ready-made pictures stayed the same to the byte, except one: the ground of "Founding Athlete" is a little higher, so words stand on it and not on the snow.

## Checks

- iPhone 17 simulator, iOS 27.2, on a local backend.
- With real taps · From a title's page to the picture, on to the composer, a caption with the keyboard, for the squad only, posted, the achievement opened from the post, and the post deleted.
- All fifteen kinds above. An athlete's and a squad's, posted twice, posted without a connection and then with one, shared again from the post.
- The picture that left the app, read back from the phone: 1,080 × 1,350 pixels, with the drawn colors. It is in Display P3, like an iPhone's own screenshots.
- A workout's picture, sending it to the squad and posting it, because they share the new frame.
- What a screen reader gets, read from the app: "National Runner-up, United States, Fall 2026".
- In light, and at a very large text size, where the words stand above the picture.

![In light, and at a very large text size](achievement-share/light-and-large.jpg)

- Other sizes · Drawn at five sizes inside the same simulator, not run on those devices.

![At 360 × 800, 375 × 812, 390 × 844, 393 × 852 and 430 × 932](achievement-share/sizes.jpg)

- Database · 54 tests for Social, 11 of them new: only my own awards or my squad's, once per person, what the card holds and what it doesn't, and what happens when an award is taken back.

**Not checked** · Android, VoiceOver, TalkBack, a release build and physical devices, and how other apps show the picture.

## For Caleb

- **The privacy page and the terms say nothing about Social**: posts, comments, private messages, the squad's chat, following and blocking. That was so before this change. Both stores expect it, and Apple also expects rules against abusive content in the terms. It should be written before a release.
