# Phase 7 · The squad's page

The Squad tab is now about six people. It opens with the squad's own picture, then shows each teammate and how today went for them. Managing the squad has a page of its own. Invitations, joining, recruitment and the commitments follow in their own pull requests.

## Before and after

Before, the tab opened with bars. Who had trained today wasn't on it, the six people appeared twice, as bars and as a list under "Athletes", and someone without a squad landed on challenges:

![The Squad tab before: its top, further down, with a request to join, and without a squad](squad/before.jpg)

Now:

![The Squad tab now: its top, further down, at its end, with a request to join, and without a squad](squad/after.jpg)

Simulator captures of the real app on a local backend. The people, their pictures and their workouts are test data.

## The idea

Every athlete has a lantern on a line over a lake at night. Training lights yours, and its light falls on the water. When everybody has shown up, the sun rises between the mountains. An open place in the squad is an empty hook.

So the picture answers the question people open this tab with, "who has shown up?", before they read a word. The line under the squad's name says it in words, and the portraits stand in the same order as the lanterns.

![Lamps light one after the other, and morning comes when all six are lit](squad/morning.jpg)

It is drawn for this app in the style of the approved seasonal prints and wears the season's colors:

![The same lake in winter, spring, summer and fall](squad/seasons.jpg)

## What changed for people

| Situation | Before | Now |
|---|---|---|
| Opening the tab | Bars for everybody's weekly goal | The squad's picture and name, and who has trained today |
| Teammates | A row in two different lists | Six portraits with what each of them did today. A tap opens their profile |
| Someone hasn't trained | Nothing says so | "Not yet" |
| An open place | "Open seat" in a list | An open portrait that invites when it is tapped |
| The chat | A button | Also the last message, with who wrote it, when, and how many are new |
| The week | One bar per person | Which days each of them trained, and how far they are toward their goal |
| Someone wants to join | A banner that leads to another list | The request itself with what a captain needs to decide, answered on the spot |
| Somebody asks while the squad is full | "Remove someone before you approve a request" | It says that there is no place yet, and comes after the squad |
| Where the squad stands | Not on this tab | Its place this season and what it takes to move up, one tap from Standings |
| Managing the squad | Between the teammates | "Squad settings", behind the button at the top right |
| No squad | Opens on challenges | Opens on finding one, with any request that is still waiting |
| One of the page's requests fails | An empty page with an error | Everything else shows, and a notice says what is missing |

No database change. Teammates still see summaries only: activity, minutes and points, never a route, a distance or anything from Apple Health.

## Decisions

- **Two sections, Squad and Challenges.** Challenges stay in this tab, as decided on December 8. "Activity" and "Athletes" became one page, because the activity is the athletes'.
- **People first, points last.** Nothing at the top compares teammates with each other. Points stand beside single workouts and at the end of the page.
- **No blame.** Someone who hasn't trained is "Not yet". Nothing counts missed days.
- **Days from before someone joined** count toward their week, but the squad doesn't see which days those were. A note says so when it happens.
- **Workouts in the list don't open.** The server shares a summary of a teammate's workout and nothing else, so there is nothing more to show.

## The header over a picture

Five pages open with a picture under the header: Squad, training history, a past workout, the live workout and the page after one. On some of them the large words slid under the clock and the buttons while scrolling. They now share one header, `components/picture-header.tsx`. It finds out where the words are and closes before they get there, with a short fade and a soft edge. The page's name appears in it only once the large one has gone by.

![Training history and a past workout, before and now, scrolled to the same place](squad/header.jpg)

Related: after a workout the points counted up again each time someone scrolled back to the top. They count once.

## How it works

- `components/lantern-lake.tsx` draws the lake, `components/lantern-line.ts` holds where everything hangs. The gallery of our artwork uses the same file, so both show the same picture.
- `features/squads/today.ts` turns the squad's members and the server's list of workouts into portraits, lamps, the line under the name and the week. All of it is tested without a screen.
- `lib/use-page.ts` loads a page in parts. Home and the Squad tab both use it. A part that fails keeps what it showed before, and the page says what is missing.
- `features/squads/use-squad.ts` has what the tab reads and the one way to run an action on a squad.

## Checks

- iPhone 17 simulator, iOS 27.2, on a local backend. One to six members, with nobody, some and all of them trained. A request with a place free and with the squad full. Long names, missing photos, unread messages, no message at all, somebody who joined in the middle of the week.
- No squad, with and without a request that is waiting. Loading, nothing readable, and offline with what was shown before.
- With real taps · A request, its profile and back, Approve, Decline, portraits of teammates and my own, an open place, challenges and back, the chat and its unread count, Show all, the season's place, the recap, Squad settings, and leaving a squad.
- In light and at a very large text size. From 1.5× the portraits become a list, and the week's numbers move above its days.

![In light, and at a very large text size](squad/light-and-large.jpg)

- Other sizes · Drawn at five sizes inside the same simulator, not run on those devices.

![At 360 × 800, 375 × 812, 390 × 844, 393 × 852 and 430 × 932](squad/sizes.jpg)

- With Reduce Motion the lamps are lit and the morning is there at once.
- The lake keeps the app busy for 29 ms with four lamps lit and 36 ms in the morning, once per visit, in production mode on the simulator (Apple M1). A phone still needs its own measurement.

**Not checked** · Android, VoiceOver, TalkBack and physical devices. A screen reader should get the squad's name as a heading, the line about today, and each athlete as one button with their name, whether they trained, and what they did. The picture is hidden from it.

## Known

- **Commitments** still have their old cards, and a long line in them runs to the card's edge. They follow in a pull request of their own.
- **Squad settings** still has its old look.
- **Finding a squad without knowing anyone** isn't possible yet. Matching doesn't exist on the server and needs a product decision first.
