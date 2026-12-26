# Phase 7 · Inviting, joining and starting a squad

How six people find each other. An invitation is now a picture of the squad with a free place in it. The right code lights that squad's lanterns. A new squad gets its name on the shore while it is being typed. The squad's [public page](squad-page.md) is a pull request of its own.

## Before and after

Before: a line of text in the share sheet, one long field with a button to look the code up, a sentence once the request was sent, and a form:

![Sharing the code, joining, the sent request, starting a squad and waiting, before](squad-invitations/before.jpg)

Now, in the same order:

![The invitation, joining, the sent request, starting a squad and waiting](squad-invitations/after.jpg)

Simulator captures of the real app on a local backend. The people, their pictures and their workouts are test data.

## The idea

A squad is a line of lanterns with a hook for every open place. An invitation is about one of those hooks, so that is where it hangs its sign: **You?** From there the same line tells the whole story.

| Moment | On the line |
|---|---|
| Before a code is entered | Six empty hooks |
| The code is right | The squad's lanterns light one after the other, and the sign swings in on the next hook |
| You have asked | Your own lantern hangs there, still dark |
| You are in | It lights on the days you train |
| You start a squad | Your lantern and five hooks |

Half a second, from the last character to the sign:

![Seven frames of a recording, from the code to the lit lanterns](squad-invitations/lamps.jpg)

With Reduce Motion everything stands there at once.

### The picture that is sent

It works without the app and without the link: the code is in it, large enough to read in a chat, and it says how many places are open and what the squad asks of its people. It wears the season it is sent in. No member is named.

![The invitation in winter, spring, summer and fall, and with a long name](squad-invitations/picture.jpg)

### A new squad

The page after starting one says what happens next, and its first action is the invitation. On the Squad tab the invitation stands above the empty places for as long as somebody is alone. Before, it lay behind the tab bar.

![Naming a squad, the squad that was started, its first invitation and its page](squad-invitations/starting.jpg)

## What changed for people

| Situation | Before | Now |
|---|---|---|
| Inviting | A text with the code and a link | A picture, with the text and the link next to it, or only the picture |
| Who lets people in | Not said while inviting | "Whoever uses it asks to join, and you decide", or the captain's name for everybody else |
| Entering a code | One field and "Find squad" | Eight boxes. The last character looks the squad up |
| Pasting a whole invitation | Cut off after twelve characters | The code is found in it, also in a link |
| Characters that no code has (I, O, 0, 1) | The button stayed grey without a reason | They can't be typed, and the page says so |
| Opening an invite link | The form, with the code filled in | Straight to the squad |
| What you see before asking | Name, city, number of athletes and what the squad agrees on | Also its emblem and what it says about itself |
| Your own squad, or a code while you are in another | Refused after "Ask to join" | Says so instead of offering it |
| A full squad | A badge and a sentence | Also who can tell you when a place opens up, and the way to start your own |
| After asking | "Request sent", and a way back | The squad's page with your lantern on it, and a way to take the request back |
| Waiting | "Find your squad", with the request as a row below it | "Waiting for a yes", with the squad's name |
| Starting a squad while you have asked others | Those requests were cancelled without a word | Says so before you start |
| After starting a squad | Back to the tab | "Your squad is up", and the invitation |
| Cancelling a request with VoiceOver | The button was inside a row that is read as one | Its own button |

No database change.

## Decisions

- **Outsiders never see who trained today.** That is the squad's own business. In an invitation every member's lantern is lit.
- **An invitation names nobody.** It says how many, not who.
- **Nothing promises a notification.** The page says where the captain sees a request and where the answer shows up, because nobody is told about either yet.
- **The code stays readable everywhere**, on the picture, in Squad settings and for VoiceOver, which spells it out.
- **Joining always goes through the captain**, as before. The page shows what the squad agrees on first.

## How it works

- `components/poster.tsx` is the frame for every picture that leaves the app: 1,080 × 1,350 pixels on every phone, in its own units. The picture of a workout uses it now, and comes out the same to the pixel.
- `features/squads/joining.ts` decides what a code means for you: open, asked, full, yours, or while you are in another squad. The words and the lanterns follow from that, with tests.
- `features/squads/invite-link.ts` reads a code out of typed letters, a link or a whole message, with tests. A squad called "Code Breakers" isn't one.
- `components/code-field.tsx` is the field for the six digits from an email. It now takes other codes, too.
- The sign is in `design/assets/prints/lanterns.mjs`. The app writes the word on it, so it can be translated.

## Checks

- iPhone 17 simulator, iOS 27.2, on a local backend, as captain, as member and as somebody without a squad.
- With real taps · Sending the invitation: text, link and picture arrive together. Only the picture. Typing a code in small letters. A wrong code. Pasting a whole invitation. A message to the captain. Asking, taking it back, and going back to another code. A cold start from a link. Starting a squad, inviting from it, opening it and leaving it.
- Without a connection, with "Try again" · with a full squad, your own squad, and a code while in another one.

![A wrong code, no connection, and a full squad](squad-invitations/states.jpg)

- With names of 4, 28, 39 and 40 letters, with one, four, five and six people, and in all four seasons.
- In light and at a very large text size.

![In light, and at a very large text size](squad-invitations/light-and-large.jpg)

- Other sizes · Drawn at five sizes inside the same simulator, not run on those devices. The buttons below the invitation keep the simulator's own width there.

![At 360 × 800, 375 × 812, 390 × 844, 393 × 852 and 430 × 932](squad-invitations/sizes.jpg)

**Not checked** · Android, VoiceOver, TalkBack and physical devices.

## Known

- **Notifications about a request** change the database, so they have a pull request of their own, [#252](https://github.com/calebngakinono/Squad6-2.0/pull/252). Until it is merged nobody is told, neither the captain nor whoever asked.
- **A link only works on a phone that has the app.** Without it the code still does. A link that leads to the store needs a web address, the website and a new native build (Phase 15).
- **On Android "Send invitation" sends the text without the picture**, because the system can't take both from here. "Only the picture" sends that.
- **A squad's name and what it says about itself** can't be changed later. The server has no way to do that yet.
- **Finding a squad without knowing somebody in it** doesn't exist. It needs a decision about how squads want to be found.
