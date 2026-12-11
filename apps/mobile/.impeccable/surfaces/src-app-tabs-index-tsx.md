---
version: 1
slug: "src-app-tabs-index-tsx"
primary_target: "src/app/(tabs)/index.tsx"
related_targets: []
---

# Surface brief: Home tab (flagship of the 2026-12-09 redesign)

Scope: the Home tab, first of a whole-app replacement of "Carbon & Volt". Mode: Operate (with flagship ambition: Caleb asked for premium athletic-brand confidence, not a cosmetic pass). Audience: everyday adults becoming athletes, in a squad of up to six, glancing one-handed, often outdoors. Task: see my season, my squad's week and my place, then start training in one tap. Constraints: function, data and navigation unchanged; native tab bar and controls; nothing fabricated (per-athlete data is days this week vs weekly goal, not which days); Caleb delegated the direction choice ("choose the strongest, explain why").

## Direction contract

THESIS: Home is the track under floodlights. A floodlit black header with chalk lane lines replaces the stack of dark cards: your season is a lap of the oval, your squad's week is six numbered lanes racing to the goal line. Refuses the category default of a near-black dashboard with a neon accent and stacked rounded cards.

OWN-WORLD: Floodlit black (#08080A) owns Home's header (headline, oval, lanes) in both appearances; lists to read sit below on the everyday ground (light or dark). Chalk lane lines (2pt) and chalk type, capped at 16:1; a raised black infield inside the oval; volt (#D7F25C family) marks only "you" (your lane, your marks). Barlow Condensed Black uppercase for headlines and figures, Figtree for reading. No cards on Home: rules, lanes and type do the containment.

STORY: Open the app, read one sentence about your week ("Week 50. Three down."), see how far through the season you are and what you have earned, see who in the squad is on pace, and press the one white button to train.

FIRST VIEWPORT: Top: an editorial headline in condensed black caps, two lines, with squad · city · date under it and your avatar top-right. Middle: the oval (season lap = week of 52, white arc over faded track) with season points large in the green infield. A ruled three-column row: your city rank, your squad's city rank, season workouts. Then the lanes: lane number, name, goal segments filled per day trained, finish line at the goal; yours in volt. Bottom, in thumb reach above the tab bar: a full-width white action bar ("RUN 5 KM AGAIN →") plus "Other workout".

FORM: candidate 1 of 7 (track and field), chosen as IMPECCABLE'S PICK over the assigned candidate 4 (games identity programme) by Caleb's delegation; seed: d7016b828a78f5b0. Raises kept: one reserved colour for the athlete's own state (orienteering: course purple only for the active leg); scale contrast alone builds hierarchy (type specimen); the goal is a fixed-length lane that cannot overflow (cassette j-card).

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance


REVISION 2026-12-09: the tartan red was replaced by floodlit black the same day (Caleb: the red looked cheap, not premium), and Home's results lists moved off the field onto the ground (eye strain, 2026-12-08). The direction (track, lanes, oval, volt = you) is unchanged.


REVISION 2026-12-09 (Home v2, Caleb's brief): the oval, the giant two-line headline and the squad lanes left Home. Caleb found the oval meaningless (the white run was season weeks, not anything earned), the headline too big, and Home repeating the Squad tab. New order, sized by priority: (1) Today: the workout to do now and its one action, the only floodlit block; (2) this week against my goal; (3) my season points, the gap to the next athlete, my rank, my squad's rank, workouts; (4) a compact squad glance that opens the Squad tab. Brand teal #2EE6C5 replaces volt as the "you" colour. Mode, audience and constraints unchanged; at accessibility text sizes rows stack instead of truncating.
