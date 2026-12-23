# Scoring v2: the rules

Approved 2026-12-23. The database must do exactly this; `packages/shared/scoring-reference/` holds a separate model written
from this page to check it. † = starting value with no real-world data behind it yet. For v1, see
[scoring-proposal.md](../scoring-proposal.md).

> A day with 20 minutes of training is worth 200 points. Up to an hour adds 30 more.
> Your best four days each week count in full, the next two count half.
> Your squad's score is everyone's points added together. Six seats, and every person helps.

## 1. Three separate things

| | Question | Who sees it |
|---|---|---|
| **Recorded** | Is it in the athlete's history? Always yes for a finished workout | Streaks, personal goals, history |
| **Eligible** | Does it earn competitive points? | Score, boards |
| **Confidence** | How strong is the evidence? | Shown as a level. Above Basic it never changes points |

A workout without points is never deleted or hidden.

## 2. A workout and a day

**A session counts** with 10 or more counted minutes, evidence of Basic or better, and no open hold.

**Counted minutes** are unpaused time that evidence covers:

| Evidence | Minutes it covers |
|---|---|
| Live set log | From 10 minutes before each tap to 5 minutes after it, inside the session† |
| Phone steps | The whole unpaused session, if at least 60% of its minutes have 60 or more steps† |
| Record from a watch or app | The record's own active time |

**Day.** All counted minutes together, so overlapping records count once. The day is the athlete's home-time-zone date when
the session began. A session starting within 30 minutes of one that belongs to the day before stays with that day. This never
crosses from one rule version to another.

**A day qualifies at 20 counted minutes.** v1's 15-minute HIIT exception ends.

> **To confirm with Caleb.** The approval says "the best eligible workout of the day counts" and also "implement the exact
> rules in the final specification". They differ for one case: two short sessions. This page adds their minutes (25 + 25
> minutes = 223). Counting only the best one would give 204. The maximum is 230 either way, and one session of 60 minutes
> gives the same under both. Built as written here unless Caleb says otherwise; it affects PRs 7 and 8.

## 3. Points for a day

```
M   = counted minutes, exact (seconds / 60)
day = 0                                                 if M < 20
day = 200 + half_up( 30 x (min(M, 60) - 20) / 40 )      otherwise
half_up(x) = floor(x + 0.5), applied once
```

In whole seconds `s`, as the database calculates it: `200 + floor((90 x (min(s, 3600) - 1200) + 3600) / 7200)`.

| Minutes | 20 | 25 | 30 | 40 | 45 | 50 | 60+ |
|---|---|---|---|---|---|---|---|
| Points | 200 | 204 | 208 | 215 | 219 | 223 | **230** |

Pace, distance, sets, weight, heart rate, calories, device and subscription never change points.

**Minutes 60 to 120 (20 more points) are switched off** (`second_tier_max` = 0). Software can't tell a real second session
from one workout cut in two. Turning it on needs its own switch *and* a new rule version at a season start.

## 4. Evidence

| Level | Reached by | Counts |
|---|---|---|
| Saved | Timer only, typed in by hand, steps without a started session | History, streaks, personal goals |
| Basic | A set log that reached us late, a rescued recording | Up to 2 days a week |
| Standard | Live set log, or started session + phone steps, or a record with believable distance | Fully |
| Enhanced | A record with real heart rate | Fully, same points |
| High | Two independent kinds that agree | Fully, same points |

| Activity | Phone only | With a watch or another app |
|---|---|---|
| Gym, calisthenics | 6 or more live sets, not more than 3 in 60 seconds (as in v1) | Heart-rate record |
| Run, walk, hike | "Walk or run" + phone steps | Record with distance or heart rate |
| Ride | A cycling app's record | Record |
| Swim, yoga, HIIT, sports, wheelchair workouts | **Saved, no points yet** | Record with heart rate or believable distance |

Highest believable average speed (km/h)†: run 25, walk and hike 12, ride 60, swim 7. Above it, the workout goes **on hold**
for a person. Other suspicions (sets at exactly equal intervals, the same log every day, a sudden jump) are **quiet flags**:
stored for a reviewer, never a reason to remove points automatically.

## 5. Points for a week

Monday to Sunday, by the athlete's own dates.

```
days    = qualifying days, best first; equal points: earlier date first
Basic   = only the best 2 Basic days stay in the list
places  = 1 to 4: full     5 and 6: half_up(points / 2)     7: 0
```

- Chosen again after every change, whatever order days happened or arrived in.
- Adding a workout never lowers the total.
- Most a week: 4 x 230 + 2 x 115 = **1,150**.
- A day may move from full to half when a better day comes. The total still rises. The ledger gets a new row; old rows are
  never edited.

## 6. Squads and rosters

**Weekly lineup.** An athlete's squad for a week is the one they belong to at **their own Monday 00:00**. At most six people.
Mid-week arrivals count from next Monday. Leaving stops new contributions at that moment.

**What a squad gets** from each person: the weekly rule applied *only to the days they trained as a counting member*. It is
stored in its own record, separate from personal points. Nobody's earlier points come with them.

**Official board:** squads with four or more members on the period's last day, points added up. Squads of two and three see
their own progress, not a rank.

**Example.** Ana trains every day: Mon 30, Tue 45, then 60 minutes each day. She leaves on Wednesday at 20:00. Ben joins on
Thursday and trains 60 minutes Thu, Fri, Sat, then Mon and Tue.

| | Mon | Tue | Wed | Thu | Fri | Sat | Sun | Week |
|---|---|---|---|---|---|---|---|---|
| Ana, personal | 0 | 110 | 230 | 230 | 230 | 230 | 115 | 1,145 |
| **Squad gets from Ana** | 208 | 219 | 230 | | | | | **657** |
| Ben, personal | | | | 230 | 230 | 230 | | 690 |
| **Squad gets from Ben** | | | | 0 | 0 | 0 | | **0**, then 460 the next Mon and Tue |

**Eight people a season:**

| Case | Rule |
|---|---|
| Taking a place | The first Monday in the lineup. Joining and leaving between Mondays uses none |
| Coming back to the same squad | Same place, no second one |
| Ninth person | Can join, chat and train. Points stay personal. Told **before** joining |
| Two newcomers, one place left | Earlier Monday, then earlier join time |
| Leaving or removal | Always possible, never blocked by the limit |
| Account deletion | The place and squad points stay, without a name |
| Removed for abuse, serious illness and similar | The captain asks; a moderator may grant a place. Written down, at most 2 a season |
| New season | Back to zero. A week across two seasons counts in both |

## 7. Months, seasons, corrections

- A day belongs to the month and season of its date.
- **Seasons lock 14 days after they end.** Nothing automatic changes points after that.
- **Months freeze their results after 8 days** in a stored table. Points can still change until the season locks; the month's
  result doesn't.
- Next to a locked season, its days keep their places in the shared week.
- Later corrections need two named people and a reason, and add a row.
- **Ties:** people by more qualifying days, then a shared place. Squads by more members with 8 qualifying days in the month
  (24 in the season), then a shared place. Today the tie goes to whoever got there first.

## 8. Challenges

| v1 | v2 | Open to everyone? |
|---|---|---|
| 3 workouts: 40 | 3 qualifying **days**: 40 | Yes, except athletes with only Basic evidence (2 days a week) |
| 5 workouts: 80 | 5 qualifying days: 80 | Same |
| Gold: 25 km run or 40 km walk, 120 | **Achievement, 0 points** | No, so it no longer scores |
| Squad week: 60 each | 60 each, over the Monday lineup | Yes, in a squad of 2 or more |

Most a week: 140, on top of 1,150. Gold points already earned stay. The running week finishes under the old rule.

*Challenges* give points and must be possible in any training style. *Collectibles* (distance, later others) give none.

## 9. Starting v2, and old scores

- Never recalculated. A workout keeps the version that judged it.
- v2 starts on the first day of a season. **1 March 2027 is a Monday**, so no week mixes rules. If it is missed, wait for the
  next season start.
- Before it starts: two weeks calculated silently beside v1 on staging, and the app version that explains it must be out.

## 10. What stays weak

1. Tapping through a workout at home still earns points. The weekly limits cap what it is worth.
2. Phone-only yoga, HIIT, swimming and wheelchair athletes earn no points. The app must say so.
3. Four-person squads will rarely win a large city.
4. Every † needs a season of real data.
5. Nothing here proves who trained. That is not enough for sponsored prizes.

## 11. Still open for Caleb

1. The two short sessions in section 2.
2. Titles only for athletes with 8 qualifying days in the month, 24 in the season? (Separate from "no minimum number of
   competitors", which stays.) Not built until decided.
3. Shared places on ties, instead of "first to reach it"? Planned in PR 11 as in section 7.
