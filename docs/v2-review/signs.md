# Our own signs and medals

The tab bar, the activities, the seasons and the challenge medals no longer use a symbol library.

![All 20 signs, large, chosen, small and on light](signs/set.webp)
![Bronze with one peak, silver with two, gold with three](signs/medals.webp)

## Before and after

Native captures from the iOS simulator with a local test account. Posts and badges on it are test records.

| Before | After |
|---|---|
| ![Home, challenges, squad and Social with symbols from the phone](signs/before.jpg) | ![The same screens with our own](signs/after.jpg) |

## Decisions

- **One line weight, and solid discs only for a head or the sun.** That is the whole recipe, and it is what ties a runner, a bowl and a snow crystal to the prints.
- **The phone's own symbols stay for what every phone has:** close, share, search, camera, a chevron. People already know them, and they follow each phone's settings.
- **The tab bar stays the phone's own bar.** It gets our pictures and tints them itself.
- **Medals are struck coins with peaks:** one for bronze, two for silver, three for gold, so the level doesn't rest on color. A level not reached yet is a proof in one ink, like a badge that isn't earned.
- **The badge an athlete shows is now that badge.** Beside a name it used to be the same gray medal for everyone. It is a tiny copy of the print now: chat, comments, posts, followers, standings, the squad's week and the profile.

A title beside a name stands in winter for now, because the server doesn't send the season along. The cabinet and the achievement screen have the right one. This belongs to the achievements phase.

## Checked

- iOS simulator, dark and light. Signs down to 14 points at three pixels a point.
- Tests: the app's files are what the drawings make, every sign and medal is in the manifest, medal pictures have the right size.
- Not checked: Android (its tab bar tints the same pictures), VoiceOver and TalkBack, a physical phone.

[Manifest](../asset-manifest.md) · [Style rules](../../design/assets/README.md) · [The artwork before this](artwork.md)
