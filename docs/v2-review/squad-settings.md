# Phase 7 · Squad settings and commitments

Who a squad is, and what its people have promised each other. Squad settings lost its cards, the commitments have a page to read and agree on, and the days a squad agrees on now stand over its week. Inviting, joining and starting a squad follow in the next pull request.

## Before and after

Before: a card and a row of centered links, the commitments as a table on the Squad tab, and an editor that took two lines of buttons for each kind of day:

![Squad settings, the commitments on the Squad tab, and their editor, before](squad-settings/before.jpg)

Now:

![Squad settings, the commitments, their editor, and the plan over the squad's week](squad-settings/after.jpg)

Simulator captures of the real app on a local backend. The people, their pictures and their workouts are test data.

## The idea

A squad's agreement is a week. Each day in it is one of three things, and each has a sign of its own: **six lights in a huddle** for training together, **an open disc** for training on your own, **a crescent moon** for rest. The disc is the same one that is filled in once somebody has trained, so the plan can stand directly over the squad's week and be read against it.

Before anything is agreed, there are six seats around a fire that nobody has lit yet.

![The squad has changed something, a member reads and agrees, everybody has agreed, and a squad without commitments](squad-settings/agree.jpg)

## What changed for people

| Situation | Before | Now |
|---|---|---|
| Leaving a squad | "You can join another squad afterwards" | What the server does: you keep your points, the squad keeps what you earned for it, and a different squad has to wait a week |
| The captain leaves | Named who becomes captain | Also says the rest of the above |
| The commitments | A table on the Squad tab, with "I agree" above it | A page to read, with the faces of everybody who has agreed. Yours joins them |
| Someone hasn't agreed | Nothing | "5 of 6 agreed". A number, never a name |
| The agreed days | Three rows of a table | Over the week they are about |
| Changing the days | The same day could be for training and for rest | A day means one thing |
| Going back with changes | They were gone | "Discard your changes?", also after a swipe |
| Saving a rule that is too short | "Each rule needs at least three characters", without saying which | Says so under that rule, and goes to it |
| A long rule | Cut off after one line | Wraps |
| What a captain can do about a member | Hidden behind a tap on their row | A button with three dots. The row opens the profile, for everybody |
| Removing somebody | Said that they can ask to join again | Also says what happens to the points |
| Making somebody captain | "You'll become a regular member" | Says who decides from then on, and that only they can hand it back |
| A change of home city | One line of text | Two seasons with their signs: where the squad ranks now, and from which day somewhere else |
| Searching for a city | The results came in behind the keyboard | They stay above it, on every page with a city |
| Who the squad is | Its city and how many there are | Also its name and what it says about itself |

No database change.

## Decisions

- **Reading and changing are two pages.** Everybody reads the same one. The captain gets a pencil on it.
- **Agreeing is a small moment.** The page moves to the faces, yours lands among them, and the phone taps once. Not agreeing changes nothing, so nothing counts down and nobody is named.
- **Everything a captain does asks once more.** Each question says what will happen, in full sentences.
- **Reporting a teammate's photo** moved from their picture here to their profile, one tap away, beside blocking.
- **The invite code** is large while there is a place, and small when the squad is full, because nobody can use it then.
- **Never points, never money.** The pages say so where somebody decides, not in every section.

## How it works

- `packages/shared/src/commitments.ts` turns the server's three lists of days into one plan and back. A test covers both directions.
- `features/squads/commitments-form.ts` is what the captain is changing. It knows whether a change asks everybody to agree again, by the server's own rule.
- `features/squads/view.ts` has what the pages say about people, including leaving.
- `useMySquad` in `features/squads/use-squad.ts` reads the squad for a page over the tab. Settings and the commitments share it.
- The signs are in `design/assets/icons.mjs`, the fire in `design/assets/prints/scenes.mjs`. The fire is 20 KB and only loads on its page.

## Checks

- iPhone 17 simulator, iOS 27.2, on a local backend, as captain and as member, with two, three and six people, long names, nothing agreed yet, and no connection.
- With real taps · Reading and agreeing. Setting up from nothing. Moving a day from one kind to another. Adding, removing and saving rules, and one that is too short while it is out of sight. Going back with changes, by button and by swipe, keeping and discarding them. Making somebody captain, removing somebody, a new code, the share sheet, another home city and staying after all. Opening the question before leaving.
- In light and at a very large text size.

![In light, and at a very large text size](squad-settings/light-and-large.jpg)

- Other sizes · Drawn at five sizes inside the same simulator, not run on those devices.

![At 360 × 800, 375 × 812, 390 × 844, 393 × 852 and 430 × 932](squad-settings/sizes.jpg)

**Not checked** · Android, VoiceOver, TalkBack and physical devices. Sending a report about a rule and choosing a squad photo, which only opened. The plan is read as one sentence before the people in the week, and every day in the editor says its kind and its name.

## Known

- **The squad's name and what it says about itself** can't be changed after it was started. The server has no way to do that yet.
- **Nobody gets a notification about a request to join**, neither the captain when somebody asks nor that person when the captain has decided. The server doesn't send one yet. That gets a pull request of its own, because it changes the database.
- **The squad's public page and the page to join** show the commitments in their new form, but still have their old look otherwise. They come next.
- **Notification settings** still have their old look. They belong to Phase 12.
