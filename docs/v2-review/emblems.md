# Squad emblems

Every squad has a shield of its own from its first day, before anyone uploads a photo.

![Twelve scenes in eight color sets](emblems/set.webp)

## Before and after

Native captures from the iOS simulator with a local test account.

| Before | After |
|---|---|
| ![Home, standings, squad and squad page with initials](emblems/before.jpg) | ![The same screens with the squad's shield](emblems/after.jpg) |

The podium with three sample squads, and a photo in a shield, on a temporary screen that isn't in the code:

![Shields on the podium and around a photo](emblems/podium.jpg)

## Decisions

- **People are round, squads are shields.** That holds with a photo too, so one look tells which is which in standings, followers and the Hall of Fame. A squad keeps the color of its rim around the photo.
- **The squad's id decides, not its name.** Everyone sees the same emblem, and it stays when the squad renames itself. Twelve scenes in eight color sets make 96. Two squads can share one, so the name is always beside it.
- **The scenes are the world of the seasonal prints:** summit, river, fir, lantern, geese, wave, moon, sun, cairn, paddles, lighthouse, campfire. No letters, no weapons, and nothing that stands for a country or a belief.
- **A picture in lists, a drawing when it's large.** Up to 40 points tall, a shield is a small ready-made picture. Above that, as on the squad's own page, it is drawn and stays sharp.

`Avatar` is for people only now, and `SquadEmblem` with its initials is gone. Reporting a photo works as before for both.

**Idea for the squad phase:** let the captain pick the emblem. That needs a column in the database, so it isn't in this change.

## Checked

- iOS simulator, dark and light, large text.
- A photo, a broken link and no photo, at 28, 36, 40 and 76 points: the emblem stays until the photo is there.
- Fifty different shields appearing at once keep the app's own thread busy for 28 ms, the same as fifty round portraits. Drawn live they took 124 ms, which is why lists use pictures. The 96 pictures are 314 KB together, the twelve drawings 20 KB. Measured with production code on the simulator, Apple M1.
- Medals that aren't earned yet are pictures now too, in one ink. A page of challenges can show many.
- Tests: a squad's emblem never changes, all 96 come up about equally often, every emblem has a picture in every color set, the app's files are what the drawings make, and every emblem is in the manifest.
- Not checked: Android, VoiceOver and TalkBack, a physical phone, a real uploaded squad photo (the photo above is a bundled one).

[Manifest](../asset-manifest.md) · [Style rules](../../design/assets/README.md) · [Signs and medals](signs.md)
