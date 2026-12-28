# Scoring v2: integration for the app

For Astra. It says **what the server gives and what must be understandable**, not how it looks. Layout, motion and components
stay with Concept D and [DESIGN.md](../../apps/mobile/DESIGN.md).

**Status marks:** **Now** = on `dev`. **#223** = in an open PR. **Planned** = agreed shape, not built; the PR that builds it
(number from the [checklist](checklist.md)) must update this page if a name changes. Don't call a Planned function yet.

## Five rules

1. **The app never calculates points.** It shows server numbers. No "estimated points" during a workout.
2. **v1 workouts keep their v1 card.** Choose by `workout_scores.rule_version`.
3. **Unknown codes must not break a screen.** Show the server's `reason` text.
4. **Saved is not failed.** A workout without points is in history, streaks and goals. Never call it rejected or invalid.
5. **Suspicion is private.** Only the athlete sees "on hold". Quiet flags are never sent to the app.

## 1. One workout

Read `workout_scores` as today. Existing columns keep their meaning, so installed app versions still add up.

| Field | v1 | v2 (Planned, PR 7) |
|---|---|---|
| `status` | `accepted`, `recorded`, `needs_review`, `merged`, `rejected` | Same. `merged` is not used |
| `total` | Points for this workout | What it **added to its day**, before the weekly rule |
| `base` | 170 | 200 for the workout that made the day qualify, else 0 |
| `performance` | 0–30 | Duration points it added |
| `verification` | 0–30 | Always 0: evidence no longer adds points |
| `factor` | 1 or 0.5 | Always 1 |
| `detail` | `reason`, `notes`, `merged_workouts` | Also `code`, `counted_minutes`, `level`, `day` |

```json
{
  "rule_version": "v2", "status": "accepted",
  "base": 0, "performance": 11, "verification": 0, "factor": 1, "total": 11,
  "detail": {
    "code": "counted", "reason": "Added 15 minutes to your day.",
    "counted_minutes": 15, "level": "standard",
    "day": { "date": "2027-03-02", "minutes": 60, "points": 230, "max": 230 }
  }
}
```

**The old card would show "Verified by … +0"**, and could suggest that a watch adds points. That is why PR 13 must be
installed before v2 starts.

### Three facts, never mixed

| Fact | Field | Example words |
|---|---|---|
| Recorded | the workout exists and is finished | "Saved to your history" |
| Eligible | `status`, `detail.code` | "Counts" / "Saved, no points" / "On hold" |
| Confidence | `detail.level`: `saved`, `basic`, `standard`, `enhanced`, `high` | "Confirmed by your set log" |

Above Basic, the level changes no points, so don't rank people by it or sell a watch with it.

### Codes and texts

| `code` | `status` | Say |
|---|---|---|
| `counted` | accepted | "45 minutes today: 219 points." |
| `day_full` | recorded | "230 points, the most a day can earn." |
| `day_too_short` | recorded | "15 minutes so far today. A day counts from 20." |
| `session_too_short` | recorded | "Saved. A session counts from 10 minutes." |
| `no_evidence` | recorded | "Saved to your history. It needs a set log, phone steps or a watch to score." |
| `activity_needs_record` | recorded | "Saved. Yoga can't be confirmed by a phone yet. A watch with heart rate can." |
| `basic_limit` | accepted | "Two days a week can count with a late set log. This one is saved." |
| `speed_check` | needs_review | "On hold: the speed looks unusual. You can ask a person to check." |
| `withdrawn` | rejected | "Removed from Apple Health, so it no longer counts." |

### Points pending

| Situation | How to recognise it | Show |
|---|---|---|
| Just finished | No score row, under 60 seconds | "Scoring" |
| Stuck | No score row, over 60 seconds, points on, not paused | Offer Try again (as today) |
| **Paused** | No score row and `competition_now().points_paused` | "Saved. Points are paused right now; yours will be decided later." Don't promise points |
| Scoring off | No rule version in force at the start | "Saved" and nothing about points |
| Late evidence possible | Under 7 days old (24 hours until PR 4 is merged) and not at full evidence | "Your watch may still sync" |
| On hold | `needs_review` | See `speed_check` |

A day that waited stays unscored after the pause ends, until a person releases it. `points_paused` is then false and the
workout has no score. **Planned (PR 13 needs it, PR 5 builds it):** `my_week().days[].waiting = true` for such a day. Until
then, don't call such a workout stuck if it finished more than a day ago.

## 2. The week

**Planned (PR 8):** `my_week(on_date date default today)`, only the caller's own.

```json
{
  "week_start": "2027-03-01", "week_end": "2027-03-07", "rule_version": "v2", "status": "running",
  "points": 1006, "max_points": 1150, "challenge_points": 40,
  "places": { "full_used": 4, "full_total": 4, "half_used": 1, "half_total": 2 },
  "days": [
    { "date": "2027-03-01", "minutes": 30, "day_points": 208, "place": "half", "points": 104, "level": "standard", "waiting": false },
    { "date": "2027-03-02", "minutes": 45, "day_points": 219, "place": "full", "points": 219, "level": "standard", "waiting": false },
    { "date": "2027-03-03", "minutes": 60, "day_points": 230, "place": "full", "points": 230, "level": "high", "waiting": false },
    { "date": "2027-03-04", "minutes": 72, "day_points": 230, "place": "full", "points": 230, "level": "enhanced", "waiting": false },
    { "date": "2027-03-05", "minutes": 50, "day_points": 223, "place": "full", "points": 223, "level": "standard", "waiting": false }
  ]
}
```

- **Two limits:** 230 a day (`day_points`) and 1,150 a week (`points`). `challenge_points` are extra, shown separately.
- `status`: `running`, `open` (over, late syncs still possible) or `final`.
- `place` is `full`, `half` or `none`, and **can change** when a better day comes. The week's total never drops when a workout
  is added. Always explain a day that moved.

| Moment | Say |
|---|---|
| Second workout the same day | "Now 60 minutes today: 230 points (+11)." |
| Fifth or sixth day | "Counts half: your best four days count in full." |
| Seventh day | "Saved. Your week is full, so rest is a good idea." |
| A day moved | "Today beat Monday, so Monday now counts half. Your week went up by 126." |

Never push someone to train on a sixth or seventh day.

## 3. Squad contributions and the roster

**Planned (PR 9):** `squad_week(squad_id, on_date)`, members only.

```json
{
  "week_start": "2027-03-08", "points": 3120, "on_official_board": true, "members_needed": 4,
  "season_places": { "used": 7, "total": 8, "granted": 0 },
  "members": [
    { "user_id": "…", "name": "Ana", "counts": true, "counts_from": null, "reason": null, "points": 657 },
    { "user_id": "…", "name": "Ben", "counts": false, "counts_from": "2027-03-15", "reason": "joined_this_week", "points": 0 },
    { "user_id": "…", "name": "Cleo", "counts": false, "counts_from": "2027-06-01", "reason": "no_place_left", "points": 0 }
  ]
}
```

- **A squad's number is not the sum of its members' personal points.** It holds only days trained while they counted. Label them
  "for the squad" and "personal". Never add personal totals together in the app.
- `on_official_board` is false with fewer than `members_needed` members: show progress, not a rank.
- Don't show minutes, evidence levels or holds of a teammate.

| Moment | Say |
|---|---|
| Joined mid-week | "Your points count for the squad from Monday." |
| **Before** joining a squad with no place left | "This squad has used its 8 places this season. You can train together; your points count for it from 1 June." Then let them choose |
| Captain, 7 of 8 used | "One place left this season." |
| Leaving | "You keep your points. The squad keeps what you earned for it." |

**Planned (PR 9):** the join and request screens read `squad_places(squad_id)` →
`{ "used": 8, "total": 8, "would_count": false, "counts_from": "2027-06-01" }`.

## 4. Practice, ranked play and titles

**#223:** `competition_now()` returns three more fields for each current period.

```json
[
  { "id": "2027-01", "kind": "month", "status": "active", "ranked": false, "titles": false, "points_paused": false },
  { "id": "2027-winter", "kind": "season", "status": "active", "ranked": true, "titles": true, "points_paused": false }
]
```

(Shortened; the existing fields are unchanged. The month and the season can differ, as here.)

| `ranked` | `titles` | Board | Trophies, "who will win" |
|---|---|---|---|
| false | false | Works normally, labelled **"Practice"** | Hide. No countdown to a title |
| true | false | Official | "No titles this season" |
| true | true | Official | As today |

- A missing field (older server) means: show no label and promise no title.
- A practice period never becomes official later. Its final standings are still frozen.
- **Sponsored rewards don't exist.** Show nothing, not even "coming soon".
- **Planned (PR 11):** equal results share a place: `rank` 1, 1, 3. Podiums must handle two firsts.

## 5. Walk or run (PR 12, contract only)

**Entry:** one row, "Walk or run", near the day's program on Home. No activity grid. Gym and Calisthenics stay the main thing.
Its exact place is Astra's decision; please settle it before PR 12 starts.

1. Tap starts immediately: that is the intent. Steps alone never create a workout, and the app never offers "you walked at noon".
2. Works with the phone locked. No GPS, no watch needed.
3. Finish: "32 minutes, confirmed by your phone's steps: 209 points."

**Start (Planned):** `start_workout(client_session_id, activity => 'walk', variant => 'walk_or_run')`. It is stored and shown as
"Walk or run". The athlete may rename it; that stays their own label. **Steps:** the existing `add_motion_samples(session_id,
samples)` with steps per minute, read from the phone's history at Finish.

- **Never show distance or pace** from phone steps: Apple calls them estimates.
- Forgot to finish: "You seem to have stopped at 18:42. Finish there?" The athlete decides.

### Permissions

| Permission | When to ask | If refused |
|---|---|---|
| Motion & Fitness (new, iPhone) | At the first "Walk or run", after one sentence why | The workout still runs and is saved: "No points without steps or a watch. You can allow it in Settings" |
| Apple Health workouts and heart rate (now) | As today | iOS doesn't tell an app that reading was refused. Say "nothing found", never "you refused" |
| Location | **Not needed.** Only for the optional gym check, as today | – |

Suggested system text: "Squad Six uses your steps during a workout you start, to confirm that you were moving."

**Build work:** `expo-sensors`; the location plugin in `apps/mobile/app.json` has `"motionUsagePermission": false`, which may remove
the text the pedometer needs. **A missing text crashes the app**, so read the built `Info.plist` first. Needs a new build,
new App Store privacy answers and a change to the privacy page. Android follows later.

**On a real phone:** locked for 30 minutes, permission refused, phone left behind, treadmill, watch syncing a day later.

## 6. Activities that can't earn points with a phone alone

| Activity | Phone only | Earns points with |
|---|---|---|
| Gym, calisthenics | Yes: 6 or more live sets | – |
| Walk, run, hike | Yes, after PR 12 | Until then, a watch or another app's record |
| Ride | No | A cycling app or watch |
| Swim, yoga, HIIT, sports, wheelchair workouts | No | A watch with heart rate, or a believable distance |

Say it **before** the start where a choice is made, and again on the result. "Saved, no points yet" is a limit of the phone, not a
judgement: "We can't confirm yoga from a phone yet. It still counts for your streak and weekly goal."

## 7. Challenges (PR 10)

`my_challenges()` keeps its shape. In v2, bronze and silver count **qualifying days**. The distance goal leaves the medal ladder
and becomes an achievement.

```json
{ "key": "distance_week", "title": "Distance week", "points": 0, "goal": "25 km run or 40 km walk in a week" }
```

- Draw the tiers the server sends, not a fixed three. Done: `climb-line.ts` places as many mountains as there are tiers, and `levelsOf()` in
  `features/challenges/view.ts` makes a row for each. **Still to do in PR 10:** `measure` knows `accepted_workouts` and `distance_goal` only. A
  new one has to go into `myChallengeSchema` first, or the app leaves the whole challenge out.
- Show collectibles apart from challenges, without "+0".
- Gold won under v1 keeps its medal **and** its points.

## 8. Files that will change in PR 13

`features/workout/{score-summary,score-card,outcome-card}`, `packages/shared/src/{scoring,outcome}.ts`,
`features/challenges/{view,week}`, Home, Squad, Join and Standings, web support and privacy text. My side brings schemas,
texts and tests; Astra's side the components. **Whoever starts first says so in the [checklist](checklist.md).**

## 9. Check before release

- [ ] A v1 workout still reads correctly next to a v2 one.
- [ ] Every code has one text; an unknown code shows the server's reason.
- [ ] A workout without points shows that it is saved.
- [ ] A half day, a moved day and a full week are explained in words, not only colour.
- [ ] Practice boards promise no title.
- [ ] Large text and VoiceOver read "104 of 208 points, counts half".
