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
- **Drawn live.** An emblem is three to five large shapes, so it needs no ready-made picture.

`Avatar` is for people only now, and `SquadEmblem` with its initials is gone. Reporting a photo works as before for both.

**Idea for the squad phase:** let the captain pick the emblem. That needs a column in the database, so it isn't in this change.

## Checked

- iOS simulator, dark and light, large text.
- 60 different shields on one screen: 19 to 31 ms on the main thread for all of them, in a debug build. All twelve drawings are 19 KB together.
- Tests: a squad's emblem never changes, all 96 come up about equally often, the app's files are what the drawings make, every emblem is in the manifest.
- Not checked: Android, VoiceOver and TalkBack, a physical phone, a real uploaded squad photo (the photo above is a bundled one).

[Manifest](../asset-manifest.md) · [Style rules](../../design/assets/README.md) · [Signs and medals](signs.md)
