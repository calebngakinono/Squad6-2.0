# Phase 10 · Writing a post

The fifth part of Phase 10, after [the feed](feed.md). Whoever has just trained should be able to tell their squad in a few seconds, and see beforehand exactly what the others will see. The old page was a form: a field, two buttons, a switch and a note, and the post only took shape once it was out.

## Before and after

![Three pairs, each before and now: an empty post, a photo from the library, and a workout shared from its own page](composer/before-after.jpg)

Simulator captures of the real app on a local backend. The people, their photos and workouts are test data.

## What changed for people

| Situation | Before | Now |
|---|---|---|
| Writing a post | A form with a field, buttons and a switch | The page is the post: my name, the picture from edge to edge, and the words in the size and the place they will have |
| Right after a workout | Social asked the same as ever | It asks for that workout for the next 12 hours, and one tap puts it into a post |
| Adding a workout | Only from the workout's own page | From the post too: my last six workouts of the past two weeks that aren't out yet |
| A photo from the library | iPhone cut a square out of it | The whole photo |
| A video from the library | "That video couldn't be read" | It is sent |
| The camera | Failed on every iPhone | Takes a photo |
| Who can see it | A switch near the end of the page | Under my name, where the post says it later |
| While it is sending | Cancel did nothing | Cancel asks, and stops it. What I made stays on the page |
| Leaving a started post | Gone without a word | One question first |
| After posting from Social | Back in the feed, wherever it was | Back in the feed, at the new post |

## From a workout to a post

![Social asking for the workout that has just ended, the post with it, and the choice who can see it](composer/from-a-workout.jpg)

The mountains are the workout's own, as on its page. The words "Others see how many exercises and sets there were" say what goes out before it does.

## What I see is what they get

![A video in the composer and in the feed, and a run in the composer and as the finished post](composer/as-posted.jpg)

- The composer draws with the same parts as the feed, so a photo has the same shape, a few words are said a little louder in both, and a video stands on its first picture with its length.
- Only one thing goes into a post. Another choice takes its place, and the X takes it out.
- Something shared from its own page stays what the post is about. There is nothing to add or to take out, and once it is out it opens as the post it became.

## On its way

![The question before it stops, no connection, and the camera turned off](composer/on-its-way.jpg)

- A post that was stopped and got there all the same is deleted again.
- When something goes wrong, the words, the picture and the audience stay as they were.
- Somebody who has just refused the camera isn't told about it at once. The way to Settings comes when they try again.

## Faults found on the way

- **No video from a phone's library could be posted.** The app read its copy before the copy was finished, and then asked for a still picture before the video had loaded. The test videos so far had been put in place directly, so this never showed.
- The limit of 30 MB was compared with nothing.
- The camera was asked for photos and videos at once. For videos iOS needs the microphone permission, which Squad Six deliberately doesn't ask for, so it opened neither. Filming in the app stays out until somebody decides otherwise.
- A video of just under a minute said "0:60", in the feed too.
- A field could end up behind the footer when the phone was busy. That was the case on every page with a text field, and is solved for all of them in `components/in-sight.ts`.

## How it works

- No database change, no points and no scoring rule touched.
- `features/social/send.ts` sends a post and can call it back. `features/social/look.ts` decides shape and size of what a post shows, for the composer and the feed.
- `features/social/media.ts` picks and prepares photos and videos. The place and other details are taken out of a copy on the phone, before anything is sent. The original isn't touched.
- `features/social/unposted.ts` knows which of my workouts aren't out yet. The card the server writes for the post is still the only one that counts.
- `components/in-sight.ts` looks again after every move of the page, because iOS scrolls to a field by itself too, and sometimes later.
- The permission texts for photos and camera now name a post. They take effect with the next native build.

## Checks

- iPhone 17 simulator, iOS 27.2, on a local backend.
- With real taps · A photo and a video chosen from the phone's own library, its editor for videos, the library closed without a choice, 588 letters typed into one post, the audience changed, a workout taken out again, a started post swiped down, and the camera refused twice.
- Sent for real · Words for everybody and for the squad only, a photo, two videos, a workout chosen in the composer, and a run and an achievement from their own pages.
- A video with a place written into it the way an iPhone does it · The stored file has none, and is otherwise the same byte for byte.
- With the server's answers replaced inside the app · Offline, trouble on the server, words the community rules refuse, posting too fast, something already shared, and a slow answer stopped in time and too late.
- The field above the keyboard · The app blocked at six different moments while it opened. Before, one of the six ended behind the footer. Now none does.
- In light, and at a very large text size.

![In light, and at a very large text size](composer/light-and-large.jpg)

- Other sizes · Drawn at five sizes inside the same simulator, not run on those devices.

![At 360 × 800, 375 × 812, 390 × 844, 393 × 852 and 430 × 932](composer/sizes.jpg)

- Tests · 13 new ones for the shape of a post, sending and stopping, and preparing a video, and one against a local database: a workout is offered until it is posted, and its card is the one the composer showed.

**Not checked** · Taking a photo with a real camera, Android, VoiceOver, TalkBack, a release build and physical devices.

## Next

Sharing a reached challenge level. Then the squad's chat with reactions of our own, and private messages.
