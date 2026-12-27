# Phase 9 · An achievement's page

The first part of Phase 9. Every achievement has a page, and it is now about the picture somebody has earned. The trophy cabinet as a whole, a month's awards and the announcements follow in their own PRs.

## Before and after

Before: a small print in the middle of an empty page, and nothing to do there:

![An achievement before: a milestone, a title and a squad's award](achievements/before.jpg)

Now:

![A milestone, a title, a squad's award, and one that is still to be earned](achievements/after.jpg)

Simulator captures of the real app on a local backend. The people, awards and numbers are test data. "34 so far" is the server's own answer with a changed number.

## The idea

- **The print is the page.** It is as wide as the phone allows, like a poster on a wall. Under it stand its name, the day, and what it takes.
- **A title stands in its season.** The cup is on the rock of the Hall of Fame, in gold, silver or bronze, in front of the landscape it was won in. Under it is the plaque: who, against how many, and with how many points.
- **What isn't earned yet has its colors as far as you have come.** At 34 of 50 workouts, two thirds of the print are in color, from the ground up. The rest is a first proof in one ink.
- **A new one gets its colors when you open it.** An award can come while you aren't looking, because a month was closed or a workout was checked later. It waits as a proof for two weeks. Then the colors roll up once, with a short tap in the hand. For a new title the light comes over the cup, as in the Hall of Fame. An older one stands in it already.

![The colors roll up over the proof](achievements/reveal.jpg)

## What changed for people

| Situation | Before | Now |
|---|---|---|
| Which workout was it? | Not said | "The workout that earned it", one tap away. For a squad's award, "Your workout made it" where it was yours |
| What comes next? | Only on the profile | The next print, with its colors so far |
| Does anybody I know have it? | Not said | "Jules and Andre have it too", from your squad |
| Somebody else's achievement | No name on it | Whose it is, with the way to their page |
| Showing it next to your name | A button, and no way to see what it does | A switch, with your name and the badge as others see them |
| The board it was won on | No way there | "Final standings" and "Hall of Fame" |
| Won together with somebody | Not mentioned | "Shared with 1 other athlete, on the same points." |
| One that isn't earned | No page | A page of its own, opened from "Next" |
| It is hidden or gone | "Achievement not found" | "This achievement isn’t here. It may be hidden by whoever earned it." |

![What goes with an achievement: the workout, the badge, what comes next, and the squad](achievements/around.jpg)

No database change and no scoring change. What is earned, and when, comes from the server, as before.

### Later: a title next to a name

![A title next to a name, before and now](achievements/badge-seasons.jpg)

Next to a name, a title now stands in the season it was won in. All of them used to stand in winter, because the server didn't say which season it was. `featured_badges` does so since `20261226020000_badge_season.sql`, and VoiceOver reads it as well: "badge: City Champion, Fall 2026".

## Decisions

- **The picture comes first, and the rest comes in at once.** The page never waits for what goes with an award, and nothing moves while it is read. A part that can't be loaded is left out, and the page says so.
- **Privacy stays as it was.** Whoever hides their achievements is not in "In your squad", and their pages can't be opened. A workout is only shown to the person who did it.
- **A squad's next print has no colors yet.** The server doesn't tell the app how many workouts a squad has. That would be a small migration, see below.
- **What is remembered on the phone** is only which awards have been opened, so that no print gets its colors twice.

## How it works

- `app/achievement/[id].tsx` is the page. `features/achievements/use-achievement.ts` reads the award first, then everything around it at the same time. An id is an award. A name like `workouts_50` is one still to be earned, or my own once I have it.
- `features/achievements/record.ts` holds what the page says, and `progressToward` in the shared package how far somebody is. Both have tests. The reads are tested against a local database.
- `Print` takes `inked`, from 0 to 1. It replaces `proof`, which could only be on or off.
- `components/plaque.tsx` is the plaque under a cup, now one for the Hall of Fame and for a title's page.
- `features/achievements/opened.ts` remembers what has been opened. `PrintReveal` used to have its own list for that.
- Gone: `statLines` and `awardContext` in the shared package, and the page's old card.

## Checks

- iPhone 17 simulator, iOS 27.2, on a local backend.
- With real taps · From the shelf to an award, its workout, the next print, and back. From a title to its winner, the Hall of Fame and the final standings. The switch, with the result checked in the database. A gym workout finished on screen, with two new prints on the page after it.
- Milestones, weeks in a row, Founding Athlete, monthly awards, a perfect month, all three metals, squads' awards, somebody else's, a tie, long names, one that is hidden and one that doesn't exist.
- Slow, without a connection, and with everything but the award failing.
- The reveal with the rest of the page arriving in the middle of it. It isn't cut short.
- With Reduce Motion the colors are there at once.

![A tie, a long name, a part that couldn't be loaded, and one that isn't there](achievements/states.jpg)

- In light and at a very large text size.

![In light, and at a very large text size](achievements/light-and-large.jpg)

- Other sizes · Drawn at five sizes inside the same simulator, not run on those devices.

![At 360 × 800, 375 × 812, 390 × 844, 393 × 852 and 430 × 932](achievements/sizes.jpg)

**Not checked** · Android, VoiceOver, TalkBack, a release build and physical devices. The simulator's test tool moves iOS switches only with a longer touch, so a single tap on the switch is still to be tried by hand.

## For Caleb

- **How far is the squad?** With one more number from the server, a squad's next print would fill up with every workout its six people do. It needs a small migration of its own.
