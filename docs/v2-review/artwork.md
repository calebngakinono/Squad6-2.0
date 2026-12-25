# Original artwork

Every achievement now has its own picture. Before, a city title and a perfect month carried the same gray medal from the phone's symbol set.

![The whole collection: workouts, weeks in a row, squad workouts, monthly awards, Founding Athlete and seven of the 48 titles](artwork/collection.webp)

## Before and after

Native captures from the iOS simulator with a local test account. The awards on it are test records, not somebody's results.

| Before | After |
|---|---|
| ![Profile, trophy cabinet and achievement with gray medals](artwork/before.jpg) | ![The same screens with prints](artwork/after.jpg) |

## Decisions

- **The four approved landscapes are the reference.** Same plain sun, same faceted light, same swept cuts, same near-black foreground. They stay as they are, and their near-lossless originals are now in the repository.
- **One idea: the sun is showing up.** Workouts climb one mountain. Every week adds a fir, so a year is a forest in four season colors. A month is a moon. A squad is always six of something. A title is a cup in the season it was won in.
- **Drawn in code**, so all of it shares one light, one palette and one hand, stays sharp at any size, and weighs 0.8 MB for 77 pictures.
- **A number or a date sits at the lower left of every print,** like a stamp: 100, DEC ’26, FALL ’26, or a founder's own number.
- **Not earned yet is a first proof:** the next badge in one ink, until it's earned.
- Metal is never the only sign of a place. The title beside the cup says it, and screen readers skip the picture.

What changed for people: the profile's trophy cabinet, the squad's cabinet, the achievement screen and the "Next" row. No award, rule, text source or database value changed. Artwork that an older app doesn't know is left out, and the words stay.

## Look at everything

`node design/assets/gallery.mjs` writes `build/gallery/index.html`: every print large and at list size, all 48 titles, the proofs, the landscapes, and what is still missing with prompts to copy. It never ships: the page is written outside both apps and isn't committed.

[Asset manifest](../asset-manifest.md) · [Style rules, sources and performance](../../design/assets/README.md)

## Checked

- iOS simulator at 360 × 800, 402 × 874 and 430 × 932, dark and light, and with accessibility text size.
- Time on the main thread for seven more prints in a list: 45 ms drawn live, about 6 ms as ready-made pictures. Lists use the pictures.
- Tests: every achievement in the migrations has artwork, the app's files are what the drawings make, and the manifest lists everything.
- Not checked: Android, VoiceOver and TalkBack, a release build, a physical phone.

## Still to come

Icons, squad emblems, medals, empty states and the loader are next. The workout celebration, share pictures and recap follow with their phases. Six pictures need an image generator or an illustrator, and their prompts are in the manifest. The two stock photographs on Squad and Social go when their replacements are drawn.
