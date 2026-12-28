# Empty pages and loading

A new athlete sees empty pages before anything else. They showed a stock photo of a treetop, the underside of a bridge, or nothing. Now each has a scene from the world of the seasonal prints, and while something loads the sun comes up behind a ridge.

## Before and after

Native captures from the iOS simulator, signed in as a new local test account without a squad, workouts or messages. Left to right: Squad, Social, standings, messages and season recap.

| Before | After |
|---|---|
| ![Two stock photos and three pages without a picture](empty-states/before.jpg) | ![The same five pages with scenes](empty-states/after.jpg) |

![The five scenes, large](empty-states/scenes.webp)

![The loader on dark and on light](empty-states/loader.webp)

## Decisions

- **The picture says what is missing.** Six lanterns with one lit: no squad yet. Fresh snow without a track: no workouts. One goose between two summits: no messages. Three stones before sunrise: nobody has points. A valley with one lit window: nobody has posted. The badge "Unbroken Squad" is the same line of lanterns with all six burning.
- **Only where the whole page is empty.** A list or a section inside a page keeps its line of words. Otherwise a first day would be a wall of pictures.
- **A season without a workout has no card to share.** The recap used to offer "Share as image" for 0 points, 0 workouts and 0 minutes. It says now what will bring the recap to life.
- **The loader waits 0.2 seconds** before it shows, so what loads at once doesn't flicker. It stands still, with the sun between the summits, when the phone asks for less motion. Buttons and pull to refresh keep the phone's own spinner.

Removed: both stock photos, and `Photo`, `Tile` and `Grid`, which nothing used any more. `EmptyState` takes a `scene` instead of an `image`.

## Checked

- iOS simulator at 360 × 800, 402 × 874 and 430 × 932 points, dark and light, large text, and with Reduce Motion.
- A scene keeps the app's own thread busy for 14 ms when it appears, an empty box for 5 ms. Production code, simulator on an Apple M1.
- Screen readers get the words, not the picture. The loader is one element that says what is loading.
- Not checked: Android, VoiceOver and TalkBack, a physical phone.

[Manifest](../asset-manifest.md) · [Style rules](../../design/assets/README.md) · [Squad emblems](emblems.md)
