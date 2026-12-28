# Squad Six artwork

Our own pictures, drawn for Squad Six. This folder holds the **sources**. The app only gets the files that `build.mjs` writes
to `apps/mobile/assets/art`. Nothing here ships.

| | |
|---|---|
| `kit/ink.mjs` | The drawing tools: ridges, faceted mountains, firs, clouds, water, swept cuts, the uneven block edge |
| `prints/*.mjs` | The drawings. One file per idea |
| `icons.mjs` | The app's own signs: tabs, activities, seasons, competition |
| `originals/` | Near-lossless originals of pictures that weren't drawn in code |
| `manifest.mjs` | Every asset we have or still need, with prompts for what code can't draw. Written out as [docs/asset-manifest.md](../../docs/asset-manifest.md) |
| `build.mjs` · `docs.mjs` · `gallery.mjs` | Write the app's files, the manifest and the gallery |

```bash
node design/assets/build.mjs            # after changing a drawing
node design/assets/build.mjs --svg      # also build/art/*.svg, for Figma or Illustrator
node design/assets/docs.mjs             # after changing the manifest
node design/assets/gallery.mjs          # build/gallery/index.html: the whole collection on one page
```

A test in the app (`src/theme/prints.test.ts`) fails when a drawing, the app's files, the manifest and the achievements in
the database don't match.

## The idea

**The sun is showing up.** It stands for the workout somebody did although nobody made them. Everything else follows from it:

- One mountain, seen from further up, for the workouts of one person. One fir per week. **Six** of something for a squad:
  summits, lamps, lanterns, geese.
- A month is a moon. A season is a place. A title is a cup in the season it was won in.
- Every print is a small block print, 4 wide to 5 tall, with its number or edition at the lower left, like a stamp.

The four approved seasonal landscapes (`originals/first-light`) are the reference. When in doubt, put the new print next to them.

## Rules

- **Light.** One sun or moon per picture, a plain disc without outline, glow or rays. Never rays. Faces that look toward it are warm
  cream, faces that look away are ultramarine and turquoise.
- **Shape.** Mountains are faceted and cut with thin slivers, never smooth and never low-poly. Cuts and streaks rise to the
  right at about 21 degrees. The block's edge is uneven.
- **Ink.** Flat colors only. The sky is the one gradient. Five sets of ink in `kit/ink.mjs`: snow, dusk, night, noon and ember.
  The lowest fifth is a near-black foreground from edge to edge, so that a number or a date stays readable on it. Mint belongs to the app and to Founding Athlete, not to landscapes.
- **Detail.** Enough to reward a look at 224 points, simple enough to tell apart at 44. Test both.
- **Type.** Barlow Condensed ExtraBold Italic in cream, digits only inside a drawing. Words are set by the app so that they can change.
- **People.** Small, seen from afar, no faces, no uniforms, nothing military. If a person matters to the picture, it needs an
  illustrator or an image generator. Don't fake it in code.
- **Not earned yet** is a first proof: the same print in a single ink, one for dark pages and one for light ones (`theme/proof.ts`). `Print` does this with `inked={0}`.
- **Signs** have one line weight (1.8 on a 24 grid) with flat ends, and solid discs only for a head or the sun. What is ours gets a
  sign of ours. What every phone has (close, share, search, back) keeps the phone's symbol, because people already know it.
- **Emblems** are crests, not scenes: three to five large shapes that still read at 32 points, in the tones of a color set. People are
  round, squads are shields.
- **Medals and places** never rest on color. Bronze has one peak, silver two, gold three.
- **Scenes** are for a page that has nothing on it yet: five wide to three tall, one plain idea, and something in it that waits for
  someone (one lit lantern, a slope without a track). Only one stands on a page, and only where the whole page is empty. A
  list or a section with nothing in it keeps its line of words.
- **A workout** is a range before sunrise: a mountain for every exercise, as high as it has sets. A logged set brings the light
  further down, and the sun is the rest. White figures stand in that sky, so every season's sky keeps 3:1 behind them, and no star
  stands where a number or the phone's clock does.
- **A squad** is a line of lanterns over a lake at night, one for each athlete, in the order the page shows them. Training lights
  yours, and it shines on the water. An open place is an empty hook. When everybody has shown up the sun rises behind the low summit
  in the middle, clear of the lamps. Amber is the lamps' own color: in the app's type and signs it means a warning, and "done" is mint.
- **The standings** are a summit: three ledges of one near-black rock before the place of the season. They differ in height, not in
  width, and equal places stand equally high. The sun stands behind first place in a season and the moon in a month. Over all time it
  is night, under the stars. The number of a place has its metal's ink, and whoever stands there is what people came to see.
- **A champion's cup** stands on that rock too, but close by, in front of the approved landscape of the season it was won in. The
  light comes over it from the side the sun is on. A cup nobody has won yet is the same one in night blue.
- **A week of challenges** is a climb: a mountain for every level, each higher than the one before, over the lake's night. The light
  comes down from the summit in the metal of the level, bronze, silver or gold, as far as the athlete is. Every mountain has its
  name at its foot, so the level never rests on its color.
- **Motion** follows the light: things rise, come up or clear. Nothing spins or bounces, and everything stands still when the
  phone asks for less motion.
- **Not ours, not in.** No stock photographs, emoji, or drawings traced from other apps. Licensed material is listed in the manifest.

## Drawing a new one

1. Write the scene in `prints/`, with `print(name, seed, sky, draw)`. The seed makes it come out the same every time. A wide
   one gives its size last, as in `scenes.mjs`.
2. Add it to `families` in `build.mjs` and to `manifest.mjs`.
3. Run the three commands above and look at it in the gallery at both sizes, on dark and on light.

## Performance

Measured on December 25, 2026 on the iPhone simulator (Apple M1), with the app's code in production mode. The times say how long
the app's own thread is busy until the picture is on the page. An empty box takes 5 ms. Phones still need their own measurement.

| | Drawn live | Ready-made picture |
|---|---|---|
| One print | 17 to 19 ms at 224 points | 6 ms at 44 points |
| Fifty emblems | 124 ms | 28 ms, the same as fifty round portraits |
| A shelf of five prints, 124 points wide | 400 views, one for every shape | 6 views |
| One scene, the whole width of the page | 14 ms | not needed, there is one at a time |
| A workout's range with six exercises | 36 ms, once per rest. After that it only moves | not possible, it is never the same twice |
| A squad's lake with its lanterns | 29 ms with four lit, 36 ms in the morning, once. After that it only fades | not possible, it follows the day |
| The week's climb | 101 views with three levels reached, no more than one print | not possible, it follows the week |
| Memory for one print | 2.2 MB at 224 points | 138 KB in a list, 680 KB on a shelf |
| Size in the app, all prints | 520 KB of paths | 274 KB small, 657 KB medium, 467 KB first proofs with those of the medals |

So what is small, or stands in a list or on a shelf, is a ready-made picture: prints up to 168 points wide, emblems up to 40
points tall, and medals always. Everything larger is drawn. A drawing stays sharp at any size, can be recolored for a proof, exported at 1,080
pixels for sharing, and moved. Each file is read only when it is first shown. Twelve cup pictures and four places make all 48
titles. A trophy cabinet's wall can hold twenty first proofs at once, so they are ready-made too, in the inks of a dark and of a light page.
