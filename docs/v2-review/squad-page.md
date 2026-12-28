# Phase 7 · A squad's public page

What everybody else sees of a squad: from the standings, from Social, from an athlete's page. It is the last part of Phase 7. The page now starts with the squad's own picture, shows what it has won as prints on a shelf, and has a way in for somebody who was invited. An athlete's trophies stand on the same shelf.

## Before and after

Before: initials in a circle, a box with a number, the commitments as two long tables, and trophies as rows with the same medal sign:

![The page of a squad, before](squad-page/before.jpg)

Now:

![The page of a squad](squad-page/after.jpg)

Simulator captures of the real app on a local backend. The people, their pictures, trophies and workouts are test data.

## The idea

- **Its lanterns are all lit.** Who has trained today is the squad's own business, so the page never says it. Open places are empty hooks, and the line below says it in words: "5 athletes, 1 place open".
- **First who they are, then what they have won, then how they train, then what they share.** Two tables used to stand between a squad's name and everything else. What it agrees on is one line and a week now, and its rules wait behind a tap.
- **Trophies are pictures.** They stand on a shelf that runs past the edge of the page, the best first. Tap one to see how and when it was earned.

## What changed for people

| Situation | Before | Now |
|---|---|---|
| A squad with open places | "5 of 6 athletes" | Also five lit lanterns and an empty hook |
| You were invited and land here | Nothing to do but follow | "Have they invited you? Use their code" |
| You have asked to join | The page didn't know | Your own unlit lantern on the line, where your request stands, and a way to take it back |
| Your own squad | The same page, without Follow | "This is how everybody else sees your squad", and the way to your tab |
| What it agrees on | Two tables with every rule | The week at a glance. Rules on request, as before a yes in the invitation |
| Its trophies | Four rows, the rest behind "Show all" | All of them as prints |
| A squad that has closed | "That squad doesn't exist any more" in a red box | Six empty hooks: "Nobody’s here", and a way back |
| No connection | A red box | Says so, with "Try again" |
| Reporting its photo | By tapping the photo, without a sign that you could | A button in the header |

No database change, no scoring change.

![Asked to join, a full squad, a new one, one that has closed, and no connection](squad-page/states.jpg)

## The same shelf for athletes

The trophy cabinet is one component, so your profile and every athlete's page have it, too:

![Your profile and an athlete's page, each before and after](squad-page/shelf.jpg)

## Decisions

- **Nobody can ask to join from here.** Joining needs the squad's code, as before. Squads that are open to anybody would need a decision and a change on the server.
- **No place in the standings.** The server only gives the standings of your own city and country, so the page would have to leave most squads out. It shows the season's points instead.
- **The photo is reported from the header.** A picture that is a button without looking like one is hard to find.

## How it works

- `features/squads/public-page.ts` reads the page in four parts. If one fails, the others still show, and the page says what is missing.
- `lib/use-arrived.ts`: the page slides in first and is filled then. In production mode its content used to be drawn 330 to 530 ms after the tap, in the middle of the slide. It also means the lanterns light up when you can see them.
- Prints up to 168 points wide are ready-made pictures now, up from 56 ([performance](../../design/assets/README.md#performance)). Drawn live, the five on this page were 400 views. That is six pictures now, 657 KB for all 45 in the app.
- `features/achievements/shelf.ts` puts trophies in order and says what stands under them, with tests. `features/squads/joining.ts` decides what you can do here, the same way as in an invitation.
- One header for all pages that open with a picture (`components/picture-header.tsx`), now also over a list.

## Checks

- iPhone 17 simulator, iOS 27.2, on a local backend, as somebody without a squad and as a member.
- With real taps · Following and unfollowing, with the number beside it. Scrolling the shelf, opening a trophy and coming back to the same place. Opening the rules. Taking a request back. Going to the code. Reporting the photo, up to the last question.
- A name of 28 letters, a long description, five-digit numbers, a photo, and none of them.
- Slow and without a connection.
- In light and at a very large text size.

![In light, and at a very large text size](squad-page/light-and-large.jpg)

- Other sizes · Drawn at five sizes inside the same simulator, not run on those devices.

![At 360 × 800, 375 × 812, 390 × 844, 393 × 852 and 430 × 932](squad-page/sizes.jpg)

**Not checked** · Android, VoiceOver, TalkBack, a release build and physical devices. This Mac was too busy for exact times, so how smooth the slide is needs a look on a phone.

## Known

- **A long shelf is a long swipe.** Phase 9 gives the whole cabinet a page of its own.
- **The points stand alone.** Phase 8 can say how the season is going once the standings are redesigned.
- **Posts still look as before.** They are Phase 10.
