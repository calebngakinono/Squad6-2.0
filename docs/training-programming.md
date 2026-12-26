# Training programming: rules and sources

How the app builds a training program (`apps/mobile/src/features/strength/program.ts`,
`templates.ts`, `schedule.ts`). It is deterministic and free: the same answers always give the same
program, with no AI. Sample output for the test profiles is in [`program-samples.md`](program-samples.md)
(generated). The exercise catalog and its gaps are in [`exercise-catalog.md`](exercise-catalog.md).

Each rule is marked either:

- **Evidence**, meaning it follows published guidance or research (sources at the end), or
- **Product rule**, meaning it's our own choice, made so the app is simple, safe and consistent. Change those
  freely; change the evidence-based ones only with a reason.

Nothing here is medical advice, and the app says so where it matters (limitations).

## Why the old programs were basic (audit, 2026-12-18)

- **Levels:** only two ("new", "experienced"). Beginners got at most 5 exercises; everyone else got whatever
  the template listed. Session length wasn't asked.
- **Variety:** the 6-day plan repeated Push/Pull/Legs with identical sessions, and A/B days didn't exist.
- **Gaps:** back day had no biceps, bodyweight had no progressions, and only loaded lifts progressed.
- **Goals:** didn't cover fat loss or athletic performance.
- **Inputs:** priorities, limitations and preferred days weren't asked.

## Inputs

These are asked once, in "Start your journey":

- **Method:** full gym, dumbbells and a bench, or bodyweight. Bodyweight also asks which pieces of equipment.
- **Experience:** beginner, intermediate or advanced.
- **Goal:** muscle, strength, fat loss, athletic performance or general fitness.
- **Which weekdays:** 2–6 of them. The number of days is the count, pre-selected from the weekly commitment in
  account onboarding.
- **Session length:** 30–90 minutes.
- **Split:** the recommended one. Where there's another, the finished program offers it.
- **Priorities:** up to two.
- **Limitations:** shoulder, elbow, wrist, lower back or knee.

"Change setup" opens the same answers later. The program keeps its place in the week as long as the method and
the sessions stay the same (another goal, other minutes, other weekdays). Otherwise it starts at its first session.

Older saved setups still load. "new"/"experienced" read as beginner/intermediate, "Tone and endurance" reads
as fat loss, and setups without weekdays treat any day as a training day.

## Frequency and splits

| Days | Recommended | Alternative |
|---|---|---|
| 2 | Full body A/B | – |
| 3 | Full body A/B/C | Upper, lower, full body |
| 4 | Upper/lower ×2 (A/B) | Full body A/B/C/A |
| 5 | Push, pull, legs, upper, lower | Upper/lower ×2 + full body |
| 6 | Push/pull/legs ×2 (A/B variants) | Upper/lower ×3 |

- **Evidence:** train each muscle at least twice a week. It beats once a week for hypertrophy (Schoenfeld
  2016). For strength, frequency matters mostly through the volume it allows (Grgic 2018), and 2+ days a week
  is the minimum public-health dose (WHO 2020, ACSM 2011). Every option above trains each area at least
  twice; a test checks it.
- **Product rule:** which split goes with which day count. These are the conventional pairings coaches use.
  - **A and B days lead with different lifts.** Supporting exercises avoid repeating what another session
    already uses.
  - **A session that appears twice in one week is identical both times**, so its numbers can progress. Main
    lifts may repeat across the week for the same reason.

## Exercise order and selection

- **Evidence:** multi-joint lifts first, then single-joint; large muscles before small (ACSM 2009). Each
  session template lists main lifts, then secondary compound work, then isolation and core.
- **Product rule:** how each slot is filled, in order of preference.
  1. Equipment the person has.
  2. Nothing their limitations rule out.
  3. Their level: nothing two levels above. One level above only when nothing else fits. On a bodyweight
     ladder, the step at their level is preferred.
  4. In a gym, loaded exercises over easy bodyweight fillers. Pull-ups and dips count as real lifts.
  5. Variety: supporting work only.
  6. Something they already do.
  7. The library's order, classic lift first.

## How many exercises

| Level | Exercises per session |
|---|---|
| Beginner | 4–6 |
| Intermediate | 6–8 |
| Advanced | 6–10 |

- **Product rule:** the ranges come from the brief. Within a range, the session length decides: exercises are
  added in priority order until the next one would run past the minutes. Five minutes are kept for the
  warm-up, and the level's minimum always holds. When that makes a session 10 or more minutes longer than asked,
  the program says so. It is common for short sessions: with 30 minutes picked, most intermediate and nearly
  all advanced sessions run over. **Open, Caleb:** should the minutes win over the minimum?

## Sets, reps and rest

| Goal | Main lift | Secondary | Accessory | Rest (main/secondary/accessory) |
|---|---|---|---|---|
| Strength | 3–5 (beginner 5–8) | 5–8 | 8–12 | 180/150/75 s |
| Athletic | 3–6 (beginner 6–8) | 6–10 | 8–12 | 180/120/60 s |
| Muscle | 6–10 (beginner 8–12) | 8–12 | 10–15 | 150/120/75 s |
| General | 8–12 | 10–12 | 12–15 | 120/90/60 s |
| Fat loss | 8–12 (beginner 10–12) | 10–15 | 12–20 | 90/75/45 s |

Sets per exercise, by level:

| Role | Beginner | Intermediate | Advanced |
|---|---|---|---|
| Main | 3 | 4 | 5 |
| Secondary | 3 | 3 | 4 |
| Accessory | 2 | 3 | 3 |

- **Evidence:**
  - **Load range:** hypertrophy is similar across a wide range of loads, while maximal strength favours
    heavier loads (Schoenfeld, Grgic et al. 2017). So strength and athletic goals use low reps on the main
    lifts, and the others use moderate reps.
  - **Rest:** about 2–3 minutes on heavy multi-joint lifts and about 1–2 minutes elsewhere (ACSM 2009).
    Longer rest helped both strength and size in trained men (Schoenfeld 2016, rest intervals).
  - **Volume:** more weekly sets produce more growth, at least up to about 10+ sets per muscle (Schoenfeld,
    Ogborn, Krieger 2017), with 12–20 a reasonable standard for trained people (Baz-Valle 2022). Strength
    shows a smaller, graded dose-response (Ralston 2017). Beginners need less to progress (ACSM 2009, 2011).
  - **Fat loss:** resistance training's main job during fat loss is keeping muscle. Diet drives the loss
    itself (Donnelly 2009). So it uses ordinary resistance work with shorter rest and slightly higher reps,
    not "toning".
  - **Athletic performance:** strength underpins speed and power in sport (Suchomel 2016). Hence heavy main
    lifts plus single-leg and carry work in the templates.
- **Product rules:**
  - **The exact numbers** in the tables above.
  - **Timed holds:** 20–30 s for beginners, 30–45 s intermediate, 40–60 s advanced.
  - **Hard bodyweight moves** (pull-ups, dips, Nordic curls…): 3–6 / 5–8 / 6–10 reps, whatever the goal.
  - **Weekly cap per muscle** on supporting work: 12 direct sets for beginners, 18 intermediate, 22 advanced,
    plus 4 for a priority. Main and secondary lifts always stay; past the cap, isolation work is left out. In
    the samples, B lands at 13–20 sets for major muscles, inside the 12–20 band. Advanced C goes higher on
    back and shoulders because of its compound lifts.

## Priorities and limitations

- **Product rule:** each priority (at most two) adds one supporting exercise for that area to every session
  that already trains it, plus one extra set on its exercises. This follows the volume evidence above:
  more sets for a muscle, more growth.
- **Product rule:** each limitation leaves out the movements that most often load that joint heavily or at
  end range (for example: shoulder → overhead pressing, dips, handstands; lower back → deadlifts, back
  squats, barbell rows; knee → pistols, walking lunges, hack squats). The setup and the program both say it
  isn't medical advice and to see a physio or doctor for pain.

## Progression

- **Evidence:** progressive overload. Add load once the target reps are exceeded, about 2–10% (ACSM 2009).
  Short breaks of a few weeks lose little strength, and longer ones lose more (Mujika & Padilla 2000), so a
  lighter first session back is cautious, not required.
- **Product rules** (`templates.ts` `buildItem`, `ladder.ts`). Each change says why: in a word or two in the list
  of exercises ("Up 5 lb"), in full once the exercise is open and during the workout. The reason for a weight goes
  away when the person picks another weight. Weights only ever come from what the person lifted; nothing is invented.

| Situation | What happens | What it says |
|---|---|---|
| Every set at the top of the range | One plate step up (2.5 kg / 5 lb), reps from the bottom (double progression) | "Up 2.5 kg: you reached the top of the range on every set last time." |
| Inside the range | Same weight and reps as last time; the person tries for more | nothing |
| One session with a set under the bottom of the range | Same weight again | "Same weight again: aim for at least 6 reps on every set." |
| Under the bottom of the range two sessions running, at the same weight | About 10% lighter (to the nearest plate step, at least one step), reps from the bottom | "Lighter today: the last two times, some sets fell short…" |
| Exercise not done for 14 days or more | About 10% lighter and one set fewer, reps from the bottom, for that session | "First time in 4 weeks: about 10% lighter and one set fewer, to ease back in." |
| Bodyweight ladder: every set under the range twice running | One step down the ladder until the easier step is mastered again, then the harder one returns | "Knee push-up today: … Build up here and Push-up comes back." |
| Missed sessions | Nothing changes: the next session waits with the same numbers. A gap of 14 days or more counts as a break (above) | The day line on the program screen (`schedule.ts`) |

- **Changes to one session** (sets, weights, order, exercises) are for that time only. They stay with the session
  until a workout starts or the setup changes (`draft.ts`), and never change the program.
- **Product rule, the athlete's own changes to the program** (saved in their preferences; undone under "Your program"
  on the program screen):
  - **Swapping "From now on":** the pick replaces that exercise wherever the program would use it, when their
    equipment allows. Only exercises from the library can be picked, because the program is made from them. Swaps never
    chain.
  - **"This hurts":** leaves the exercise out of the program, which makes the session again without it. In a session the
    person changed, or during a workout, the swap for today opens instead. The replacement
    says "Instead of X, which you said hurt. If the pain carries on, stop and see a physio or doctor." It's
    never suggested again until they put it back.
  - At most 12 of each are kept (the preferences row is capped at 4 KB).
- **Simulation:** a simulated lifter (success, two short sessions, missed sessions, a month away) is at the
  end of `program-samples.md`.

## Bodyweight and calisthenics

- **Evidence:** progressive push-up variations improve upper-body strength (Kotarsky 2018). Push-ups at a
  load matched to the bench press gave similar strength gains (Calatayud 2015). Bodyweight training works
  when the variation gets harder.
- **Product rule:** the ladders in `exercise-catalog.md` order the variations (`ladder.ts`).
  - **Starting step:** a new program starts at the step that fits the athlete's level.
  - **Reps first:** reps climb inside the range.
  - **Moving up:** once every set (at least two) reaches the top of the main-work range for their level
    (10 reps beginner, 15 intermediate, 20 advanced; holds and hard moves use their own ranges), the next
    step takes over. The reps start low again.
  - **The bar is the same in every role,** whether the step led the session or was lighter supporting work.
    So a step never drops back because it was last done lighter.
  - **Nothing is stored.** The step is worked out each time from the person's own logged sets, so it
    follows what they really did, on any device.
  - **"Moved up from …" shows once,** the first time the new step comes up.
  - **Which variant:** where a step has several (ring dip or weighted dip), it's the one their equipment
    allows. Weighted variants then progress by weight, like gym lifts.
  - **Limits:** a move up never goes more than one level above the athlete's experience, never to
    equipment they don't have, and never to something their limitations rule out.
  - **When the ladder stops, the card says why and how to keep it hard:** the next step is above their
    experience (change it in "Change setup"), it needs equipment (named), or this is the top. To keep it
    hard: lower slowly, pause, or hold longer. Bodyweight moves that aren't on a ladder (plank, glute bridge)
    get the same line at the top of their range.
  - **Stepping back down** after two sessions under the range, and pain, are in "Progression" above.
  - A simulated 12 weeks for profile D is at the end of `program-samples.md`.
- **Product rule:** when the equipment makes a balanced program impossible, the program says so instead of
  hiding it. For example, with no bar or rings there is no vertical pull. Equipment someone doesn't have is
  never prescribed.

## Schedule

These are the states the program opens on (`schedule.ts`):

- **First session:** no gym workout finished yet.
- **Today:** a chosen training day.
- **Rest day:** names the next training day.
- **Done for today:** a session was finished today.
- **Missed:** a chosen day passed without a session. The next session simply waits.
- **Returning:** the last gym workout was 14 or more days ago.

- **Product rule:** a missed day never skips a session or doubles one up. The program order is kept and the
  person picks up where they left off.
- **Product rule:** 14 days triggers "welcome back". Detraining research shows strength is largely kept over
  short breaks and declines with longer ones (Mujika & Padilla 2000). Each exercise not done for 14 days comes back about 10%
  lighter with one set fewer (see "Progression").

## Scoring is untouched

Programs change what people are asked to do, never how a workout scores. The 170-point baseline and the
6-set rule are the server's (`docs/scoring-proposal.md`). Levels, goals and splits give no scoring
advantage.

## Sources

1. American College of Sports Medicine (2009). Progression models in resistance training for healthy
   adults. *Med Sci Sports Exerc* 41(3):687–708.
2. Garber CE et al. (2011). ACSM position stand: quantity and quality of exercise for developing and
   maintaining cardiorespiratory, musculoskeletal, and neuromotor fitness in apparently healthy adults.
   *Med Sci Sports Exerc* 43(7):1334–1359.
3. Bull FC et al. (2020). World Health Organization 2020 guidelines on physical activity and sedentary
   behaviour. *Br J Sports Med* 54(24):1451–1462.
4. Schoenfeld BJ, Ogborn D, Krieger JW (2016). Effects of resistance training frequency on measures of muscle
   hypertrophy: a systematic review and meta-analysis. *Sports Med* 46(11):1689–1697.
5. Grgic J, Schoenfeld BJ, Davies TB, Lazinica B, Krieger JW, Pedisic Z (2018). Effect of resistance training
   frequency on gains in muscular strength: a systematic review and meta-analysis. *Sports Med*
   48(5):1207–1220.
6. Schoenfeld BJ, Ogborn D, Krieger JW (2017). Dose-response relationship between weekly resistance training
   volume and increases in muscle mass: a systematic review and meta-analysis. *J Sports Sci*
   35(11):1073–1082.
7. Baz-Valle E, Balsalobre-Fernández C, Alix-Fages C, Santos-Concejero J (2022). A systematic review of the
   effects of different resistance training volumes on muscle hypertrophy. *J Hum Kinet* 81:199–210.
8. Ralston GW, Kilgore L, Wyatt FB, Baker JS (2017). The effect of weekly set volume on strength gain: a
   meta-analysis. *Sports Med* 47(12):2585–2601.
9. Schoenfeld BJ, Grgic J, Ogborn D, Krieger JW (2017). Strength and hypertrophy adaptations between low- vs.
   high-load resistance training: a systematic review and meta-analysis. *J Strength Cond Res*
   31(12):3508–3523.
10. Schoenfeld BJ et al. (2016). Longer interset rest periods enhance muscle strength and hypertrophy in
    resistance-trained men. *J Strength Cond Res* 30(7):1805–1812.
11. Donnelly JE et al. (2009). ACSM position stand: appropriate physical activity intervention strategies for
    weight loss and prevention of weight regain for adults. *Med Sci Sports Exerc* 41(2):459–471.
12. Suchomel TJ, Nimphius S, Stone MH (2016). The importance of muscular strength in athletic performance.
    *Sports Med* 46(10):1419–1449.
13. Kotarsky CJ, Christensen BK, Miller JS, Hackney KJ (2018). Effect of progressive calisthenic push-up
    training on muscle strength and thickness. *J Strength Cond Res* 32(3):651–659. (Strength improved;
    the change in muscle thickness was not significant.)
14. Calatayud J et al. (2015). Bench press and push-up at comparable levels of muscle activity results in
    similar strength gains. *J Strength Cond Res* 29(1):246–253.
15. Mujika I, Padilla S (2000). Detraining: loss of training-induced physiological and performance
    adaptations. Part I. *Sports Med* 30(2):79–87.

Sources 5, 7, 8, 13 and 14 were checked against PubMed and the publishers on 2026-12-18. The others are
standard position stands and reviews.
