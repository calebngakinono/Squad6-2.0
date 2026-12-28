# Data integrity and privacy rules

Mandatory for anything that touches workouts, metrics, points, location or anything the app tells a user
about their fitness. Squad Six only works if people trust the standings and trust us with their data.

## 1. Never fabricate fitness data

- Show only metrics that were actually measured or entered. If a metric is unavailable, show nothing or say
  "not available", never a placeholder number.
- Every metric carries a **source** (gps, healthkit, health_connect, ble_hr, pedometer, manual) and a
  **provenance**: `live`, `synced` (arrived after the workout), `manual` or `estimated`.
- Manual and estimated values are labeled in the UI. Estimated calories are never shown as sensor data.
- Insights, trends and analytics (including Nutrition insights) are computed from recorded data only. With too little data,
  say so ("Log 3 more workouts to see your weekly trend"). No generic filler insights.
- Demo, onboarding and marketing content uses obviously fictional people and is labeled "Demo".
- **Nutrition** (2026-12-08): every food records where its numbers came from (`usda`, `open_food_facts`,
  `label`, `manual` or `estimate`). Photo and description estimates name foods and guess grams only; the
  numbers always come from a USDA reference food times those grams, are marked `estimated` and shown with
  "≈", and the person checks every food before saving. A food with no reference match gets no numbers until
  the person finds it or types them in. The server refuses impossible items. Food logs never earn
  competitive points (they can't be verified); see [nutrition-proposal.md](nutrition-proposal.md).

## 2. Points are earned, not claimed

- The server calculates every award from the session, its evidence and the active scoring-rule version.
- One session can be awarded once. Corrections are reversing ledger rows with a reason.
- **A workout keeps the rule version that judged it** (2026-12-23). The ledger holds one numbered history per workout or
  challenge award whatever the version, enforced by a unique index, so a new version can never pay old workouts again.
  An athlete's day is judged by one version: the one in force when that day began.
- **Rule versions are permanent once used.** A version that has judged a workout can't be edited or moved, and no version
  can start before workouts that already exist. Switching a version off is refused if an older one would take over.
- **A closed season is closed.** Nothing re-scores it. Changing points afterwards takes `correct_workout_points()`: two
  named people, a reason, and a new ledger row. Ledger rows can't be edited or deleted by anyone; deleting an account
  only blanks the link to the person.
- **Points, ranked play, titles and sponsored rewards are separate switches** (2026-12-23), all off until an operator turns
  them on, in that order. Whether a period is official is fixed before it starts. During a pause nothing is scored under any
  version; afterwards a person decides whether the days that waited are paid. See [deployment.md](deployment.md).
- Evidence can add a small verification bonus, judged by data quality and independent evidence categories,
  never by device brand. Gym workouts reach it through the live set log; imported sports through the
  watch's heart rate (since phone GPS and steps were removed, 2026-12-18).
- Performance rewards validated, activity-specific measurements. It never rewards calories, heart rate above
  safe zones, or duration beyond the cap.
- No pay-to-win: competing is free for everyone. The Squad Six Nutrition subscription never changes points,
  multipliers, eligibility, rankings, awards or reward eligibility, and no competitive code reads entitlements.
- Sponsored challenges, if added later, stay outside competitive points.
- No uncapped duration rewards and no calorie-based rankings. Caps exist partly to avoid rewarding overtraining.
- **Strength plans are not evidence** (2026-12-01). A suggested or custom strength workout (exercises, target
  sets, reps and weights) lives only on the phone. A set reaches the server only when the athlete ticks it
  done, with the time of that tap, and only those logged sets feed the live-set-log check. Correcting a logged
  set's numbers (`update_strength_set`) keeps its original time, so a fix never looks like a new set.
  Suggested weights come only from the athlete's own past sets (one step up after topping the rep range on
  every set); with no history the weight field starts empty. Log set in the gym dock is the same tick.
- **Gym rest timer and personal bests are phone-side views** (2026-12-07). The rest countdown is wall-clock on
  the phone and never sent. Personal bests and the estimated 1-rep max (Epley, sets of 1–12 reps) are worked
  out on the phone from the athlete's own logged sets, labelled "Entered by you", and never feed points.
  Nothing is a "best" the first time an exercise is logged.
- **Exercise videos** come from wger.de (CC BY-SA 4.0). We host copies re-encoded smaller for phones (format only,
  which the license allows) and always show the author, source and license.
- **Social is opt-in, every time** (2026-12-01). Nothing is posted automatically. A shared workout or
  challenge tier is a card the server builds from the record (activity, minutes, outcome, points; distance only
  if the athlete ticks it), never routes, heart rate, Apple Health data or precise location. Since 2026-12-27 it also
  says how many sets each exercise had, which draws its picture, and never which exercises, weights or repetitions. A shared achievement
  (2026-12-26) says what it is, whose, when, and in which city or country, and none of the numbers behind it. A shared
  season (2026-12-26) shows how its weeks compare with each other. Every number, award and place on it was chosen by the
  person, a season of practice has no places, and a squad's season has totals only.
  Photos and videos
  are stripped of metadata on the phone (JPEG segments; MP4 `udta`/`meta`/`uuid` boxes blanked in place) and
  refused if a location tag remains. Squad-only posts reach current squad members only, and Social never reads
  squad chat. A profile shows the squad and season points only for people who appear in the rankings.
- **Imported workouts** (2026-12-01) say where they came from: "Imported from Ladder through Apple Health",
  duration "Recorded by Ladder", heart rate "Synced from Apple Health", and active energy "Estimated by
  Ladder" (calories are always someone's estimate). Squad Six never claims it recorded them live. Nothing is
  imported without the person's choice (asked each time, or the automatic setting they turned on).
- **Push notifications** carry only what the person would see in the app anyway: points from the scorer,
  a teammate's name, activity and points, and the first 100 characters of a squad chat message (iOS "Show
  Previews" decides whether that shows on the Lock Screen). Never location, routes, heart rate or another
  squad's content. Each kind can be turned off; quiet hours hold them back; daily caps stop floods.
- **Step cues** on the lock screen are local notifications scheduled on the phone. Nothing about the plan or the
  workout is sent to a notification service.

## 3. Location

- Precise coordinates and GPS routes are visible to their owner only. Teammates, feeds and leaderboards show
  city at most.
- Location is read only for the opt-in gym check, while the app is in use, and only with permission. Older
  builds recorded GPS during outdoor workouts; that stopped on 2026-12-18.
- **Gym check (2026-12-19, `home_gyms.sql`):** opt-in per saved place. The app asks for location only when the
  athlete saves a place's spot ("I'm here now"), and only while in use: no background location, no motion
  permission. The spot is stored in the phone's keychain, never on the server. At workout start (only when the
  start reaches the server within 5 minutes, so an offline start replayed later isn't checked against wherever
  the phone is by then) the phone takes one reading and compares it with the spot. A match is within 150 m, with
  a reading accurate to 100 m, and never a simulated location. The server stores only `location_checked`, can
  accept it only within 2 hours of the start, and treats it as a claim. It earns **no points and no verification
  category**, and nothing about it is shown to anyone but the owner.
- Photos (profile pictures, chat photos, posts) are re-encoded on the phone and have their metadata (EXIF GPS,
  XMP, camera details) stripped before upload (`apps/mobile/src/lib/jpeg.ts`, unit-tested); the upload is
  refused if any location block remains. Videos in posts get the same treatment in a copy on the phone
  (`apps/mobile/src/lib/mp4.ts` and `features/social/media.ts`, unit-tested), and so does their still picture.

## 4. Health data

- Read health-platform data only after the user grants permission, only the types the feature needs, and only
  for the purpose shown in the permission prompt.
- Apple and Google restrict how health data may be used (no advertising, no selling). Follow their current
  rules before shipping any health integration.
- Measurements (weight, height etc.) are optional and owner-only.

## 5. Prizes and rewards

- Sponsored physical prizes are on hold (Caleb, 2026-12-19). Copy must not imply they exist.
- There are no drawings, cash prizes or guaranteed physical rewards. Digital achievements and championship
  titles are the rewards. Physical rewards may only come from a confirmed sponsor, with published official rules,
  and subscribers never get extra chances.
- No prize campaign goes live without funding, eligibility rules and legal review, approved by Caleb.

## 6. Account deletion

- Users can delete their account in the app. Deletion removes their personal data and auth user. Ledger rows
  that affect other people's standings are anonymized, not left pointing at a person.
- The app deletes the person's photo files (profile pictures and chat photos) first. Any file left behind
  can't be read by anyone, because Storage only serves a file while a profile or a live message points at it.
