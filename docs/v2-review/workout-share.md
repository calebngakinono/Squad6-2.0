# Phase 6 · The picture people share

What a finished workout looks like when it leaves its page: as a picture for other apps, in the squad's chat and as a post on Social. It follows [the page after a workout](workout-finish.md).

## Before and after

Before, from left to right the share sheet, the composer and the feed:

![The share sheet, the composer and the feed before](workout-share/before.jpg)

Now:

![The share page, the composer and the feed now](workout-share/after.jpg)

Simulator captures of the real app on a local backend. The account and its workouts are test data.

## The idea

Someone who sees this picture elsewhere doesn't know the app. So it has to be worth looking at first and say one thing at a glance. It is the workout's own range with the sun up, what it earned in the sky, and under its name what was really done. No two are the same, because no two workouts are.

A run or a class has no sets to draw mountains from. It stands in its season's landscape instead, with the distance or the points as the large figure.

![Nine pictures: a gym workout in all four seasons, a very short one, runs and yoga](workout-share/pictures.jpg)

## What changed for people

| Situation | Before | Now |
|---|---|---|
| The picture | A small green box with "47m" and a barbell behind it | 1,080 × 1,350 pixels on every phone, an upright 4:5 |
| What it says | Activity, time, points | What it earned, its name, minutes, exercises, sets, new bests, the date and the squad with its shield |
| A workout without points | "No points" or "Timer only, no points" on the picture | Leads with how long it was and claims nothing else |
| Where it is shared | A sheet that appeared at once | A page that slides up, can be swiped down and has room for the picture |
| Closing it right after tapping Share picture | Could leave an empty layer over the app that swallowed every touch until a restart | Closes, and the app goes on |
| Saving it to Photos | iOS asked for access to the whole photo library, with a text about choosing a profile photo | It asks only to add a picture, and says which. **Needs a new build** |
| What the file is called | `BE1FCC95-D51D-44A7-….png` | `Full body C, Dec 25.png` |
| Sending it to the squad | A line of text and a link took the button's place | The button itself becomes "Open chat", and nothing moves |
| Writing the post | A box with the numbers | Exactly what the post will look like |
| In the feed | The green box | The season's landscape from edge to edge, like a photo |

![Saving to Photos before, then the phone's own share sheet and its question now](workout-share/photos.jpg)

No database change and no scoring change. Social and the squad's chat still show only what the server stored.

## How it works

- `posterWords` in `features/history/share-card.ts` decides what the picture says. Distance leads if the phone's own GPS measured one, then points if it earned some, then time.
- `features/history/poster.tsx` draws it on 360 × 450 units. How many points one unit is depends on the screen's density, so the file has the same size on every phone. On the page it is only scaled down, with a thin edge that isn't in the file.
- `app/share-workout.tsx` is the one place to share from: after a workout, from a past workout and from the share icon of someone's own post. The workout is handed over in memory by `openShare`, not in the address, so no link can put invented numbers on a picture.
- `useSharePicture` in `lib/share-image.ts` makes and names the picture. The season recap uses it too.
- `features/social/posted-workout.tsx` is a workout in a post, in the feed and in the composer.
- `SeasonArt` can now be dark only in its upper left corner (`words="corner"`), so more of the landscape shows.
- `PictureStatusBar` keeps the clock white while a sheet lies over a page with a picture. In light mode it had turned black on dark blue.
- Removed: `Sheet`, which only this used, `ResultCard`, the share button of the chat, and the format "47m".
- `NSPhotoLibraryAddUsageDescription` is new in `app.json`.

**The empty layer.** React Native asks its `Modal` to close itself. If the phone's share sheet is just opening on top, iOS closes only that one, and the emptied modal stays. The earlier sheet was such a modal. A page of the app's own navigation is closed from below, together with everything on it.

## Checks

- iPhone 17 simulator, iOS 27.2, on a local backend, with real taps · Sharing from the finished workout, a past workout, a post and the season recap. The picture saved to Photos and read back: 1,080 × 1,350 pixels. Sent to the squad, into the chat and back. Posted with a caption, and the post compared with what the composer had shown. Without a connection the picture can still be shared, only without the squad.
- Closing · The page closed right after the tap, and at eight moments from 0 to 900 ms around the opening of the phone's sheet. The app reacted to the next tap every time once the phone's sheet was gone. With the earlier sheet it had stopped reacting.
- The new permission text was tried by adding it to the app installed on this simulator. A build with it has not been made.
- Pictures · Every season with mountains and with its landscape, one exercise and twelve, no points, four-digit points, a marathon, a very long name, a very long squad name and no squad.
- From a post, without a squad, in light, and at a very large text size. The words on the picture keep their size, because it is made for other people's screens.

![From a post, without a squad, in light, and at a very large text size](workout-share/states.jpg)

- Other sizes · Drawn at five sizes inside the same simulator, as a plain page and not as a sheet, not run on those devices.

![The page at 360 × 800, 375 × 812, 390 × 844, 393 × 852 and 430 × 932](workout-share/sizes.jpg)

- Read aloud · The picture is one phrase: "Full body C, Dec 25. 220 points, 47 minutes, 6 exercises, 20 sets and 3 new bests. QA Early Birds 8520." VoiceOver itself was not used.

**Not checked** · Android. VoiceOver, TalkBack and physical devices. Instagram and other apps, which the simulator doesn't have.

**Known**

- A gym workout in the feed shows its season and not its own mountains, because the server doesn't keep the number of sets with a post. That belongs to the social phase, like the look of a shared workout in the chat.
- The same workout can be sent to the squad again by opening the page again. It could before.
- Twice, when something had been tapped while it was still opening, the phone's own share sheet then ignored taps outside it. The second time its buttons were tried: Copy closed it, and the app went on normally. Seen on the simulator only.
- There is no upright picture for stories yet. It needs the upright landscapes in the [manifest](../asset-manifest.md).
