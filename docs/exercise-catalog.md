# Exercise catalog coverage

Generated from `apps/mobile/src/features/strength/library.ts`, `form.ts` and `videos.json` by
`catalog.ts`. Do not edit by hand: run `pnpm exec vitest run catalog -u` in `apps/mobile`
(a test fails while this file is out of date).

## Summary

| Group | Exercises | Video | Own instructions | Set-up tip | On a ladder |
|---|---|---|---|---|---|
| Gym (needs gym equipment) | 51 | 37 (73%) | 8 (16%) | 0 | 0 |
| Bodyweight / calisthenics | 57 | 2 (4%) | 41 (72%) | 21 | 42 |
| **All** | 108 | 39 (36%) | 49 (45%) | 21 | 42 |

Every exercise has instructions (steps and common mistakes): its own when the movement differs from
its pattern, otherwise the pattern's shared guide. **Video** counts only licensed clips: all are from
wger.de, CC BY-SA 4.0, credited in the app. No URL is ever made up; `videos.json` is the only list.

## Videos: why bodyweight coverage is low

All clips in `videos.json` were re-checked against wger.de's API on 2026-12-18 (address, license and
author match). wger.de's whole library was checked the same day: 178 clips, all CC BY-SA 4.0. Only
two are bodyweight exercises (pull-ups and dips, both already used), and there are no further exact
matches for the gym exercises without a video. Closing the gap needs another licensed source:
YMove was chosen on 2026-12-07 (`docs/exercise-media.md`) and is deferred until Caleb approves the
subscription. Until then the app shows the muscles it works, the steps and the mistakes for those.

On 2026-12-25 frames of every clip were compared with the exercise it plays for. One was wrong: the
Romanian deadlift clip shows dumbbells, so it now belongs to the dumbbell version.

## Bodyweight ladders

Each step is harder than the one before; several exercises on one step reach the same difficulty with
different equipment.

### Push-up

| Step | Exercise | Needs | Level | Video |
|---|---|---|---|---|
| 1 | Incline push-up | Nothing | beginner | – |
| 2 | Knee push-up | Nothing | beginner | – |
| 3 | Push-up | Nothing | beginner | – |
| 4 | Feet-elevated push-up | Nothing | intermediate | – |
| 4 | Ring push-up | Gymnastic rings | intermediate | – |
| 5 | Archer push-up | Nothing | advanced | – |
| 6 | Pseudo planche push-up | Nothing | advanced | – |

### Pull-up

| Step | Exercise | Needs | Level | Video |
|---|---|---|---|---|
| 1 | Scapular pull-up | Pull-up bar | beginner | – |
| 2 | Negative pull-up | Pull-up bar | beginner | – |
| 2 | Band-assisted pull-up | Pull-up bar + Resistance bands | beginner | – |
| 3 | Chin-up | Pull-up bar | intermediate | – |
| 4 | Pull-up | Pull-up bar | intermediate | ✓ |
| 5 | Archer pull-up | Pull-up bar | advanced | – |
| 5 | Weighted pull-up | Pull-up bar + Weighted vest | advanced | – |

### Row

| Step | Exercise | Needs | Level | Video |
|---|---|---|---|---|
| 1 | Inverted row | Nothing | beginner | – |
| 1 | Ring row | Gymnastic rings | beginner | – |
| 2 | Feet-elevated inverted row | Nothing | intermediate | – |

### Squat

| Step | Exercise | Needs | Level | Video |
|---|---|---|---|---|
| 1 | Assisted squat | Nothing | beginner | – |
| 2 | Bodyweight squat | Nothing | beginner | – |
| 3 | Split squat | Nothing | beginner | – |
| 4 | Bodyweight Bulgarian split squat | Nothing | intermediate | – |
| 5 | Shrimp squat | Nothing | advanced | – |
| 6 | Pistol squat | Nothing | advanced | – |

### Dip

| Step | Exercise | Needs | Level | Video |
|---|---|---|---|---|
| 1 | Bench dip | Nothing | beginner | – |
| 2 | Negative dip | Dip bars | intermediate | – |
| 3 | Dip | Dip bars | intermediate | ✓ |
| 4 | Ring dip | Gymnastic rings | advanced | – |
| 4 | Weighted dip | Dip bars + Weighted vest | advanced | – |

### Core

| Step | Exercise | Needs | Level | Video |
|---|---|---|---|---|
| 1 | Dead bug | Nothing | beginner | – |
| 2 | Hollow hold | Nothing | intermediate | – |
| 2 | Lying leg raise | Nothing | beginner | – |
| 3 | Hollow rock | Nothing | intermediate | – |
| 3 | Hanging knee raise | Pull-up bar | beginner | – |
| 3 | Tuck L-sit | Parallettes | intermediate | – |
| 4 | Hanging leg raise | Pull-up bar | advanced | – |
| 4 | V-up | Nothing | intermediate | – |
| 5 | L-sit | Parallettes | advanced | – |
| 5 | Toes-to-bar | Pull-up bar | advanced | – |

### Pike and handstand

| Step | Exercise | Needs | Level | Video |
|---|---|---|---|---|
| 1 | Pike push-up | Nothing | beginner | – |
| 2 | Elevated pike push-up | Nothing | advanced | – |
| 3 | Wall handstand hold | Nothing | intermediate | – |
| 4 | Wall handstand push-up | Nothing | advanced | – |

## What each bodyweight set-up can train

The highest ladder step reachable with that equipment (– means the ladder can't be trained at all).
The program engine uses this to explain limits instead of prescribing equipment someone doesn't have.

| Set-up | Push-up | Pull-up | Row | Squat | Dip | Core | Pike and handstand |
|---|---|---|---|---|---|---|---|
| No equipment | 6 | – | 2 | 6 | 1 | 4 | 4 |
| Pull-up bar | 6 | 5 | 2 | 6 | 1 | 5 | 4 |
| Pull-up bar + bands | 6 | 5 | 2 | 6 | 1 | 5 | 4 |
| Rings | 6 | – | 2 | 6 | 4 | 4 | 4 |
| Bar + dip bars | 6 | 5 | 2 | 6 | 3 | 5 | 4 |
| Rings + bar + dip bars | 6 | 5 | 2 | 6 | 4 | 5 | 4 |
| Everything | 6 | 5 | 2 | 6 | 4 | 5 | 4 |

With no equipment there is no vertical pull (pull-up ladder) and rows need a sturdy table; a pull-up
bar or rings is the single most useful thing to add.

## Every exercise

| Exercise | Pattern | Type | Level | Needs | Video | Own instructions | Tip |
|---|---|---|---|---|---|---|---|
| Back squat | squat | compound | intermediate | barbell | ✓ | – | – |
| Goblet squat | squat | compound | beginner | dumbbell | – | ✓ | – |
| Leg press | squat | compound | beginner | machine | ✓ | ✓ | – |
| Front squat | squat | compound | advanced | barbell | ✓ | – | – |
| Hack squat | squat | compound | beginner | machine | ✓ | – | – |
| Bodyweight squat | squat | compound | beginner | nothing | – | – | – |
| Romanian deadlift | hinge | compound | intermediate | barbell | – | – | – |
| Dumbbell Romanian deadlift | hinge | compound | beginner | dumbbell | ✓ | – | – |
| Deadlift | hinge | compound | advanced | barbell | ✓ | ✓ | – |
| Kettlebell swing | hinge | compound | intermediate | kettlebell | – | ✓ | – |
| Single-leg Romanian deadlift | hinge | compound, one side | beginner | nothing | – | – | – |
| Bulgarian split squat | lunge | compound, one side | beginner | dumbbell + bench | ✓ | – | – |
| Walking lunge | lunge | compound, one side | beginner | dumbbell | ✓ | – | – |
| Step-up | lunge | compound, one side | beginner | dumbbell + bench | – | – | – |
| Reverse lunge | lunge | compound, one side | beginner | nothing | – | – | – |
| Split squat | lunge | compound, one side | beginner | nothing | – | – | – |
| Hip thrust | glute_bridge | compound | intermediate | barbell + bench | ✓ | ✓ | – |
| Dumbbell hip thrust | glute_bridge | compound | beginner | dumbbell + bench | – | – | – |
| Glute bridge | glute_bridge | compound | beginner | nothing | – | – | – |
| Leg curl | knee_flexion | isolation | beginner | machine | ✓ | – | – |
| Dumbbell leg curl | knee_flexion | isolation | beginner | dumbbell + bench | – | – | – |
| Nordic curl | knee_flexion | isolation | advanced | nothing | – | – | ✓ |
| Leg extension | knee_extension | isolation | beginner | machine | – | – | – |
| Standing calf raise | calf | isolation | beginner | machine | ✓ | – | – |
| Dumbbell calf raise | calf | isolation | beginner | dumbbell | – | – | – |
| Calf raise | calf | isolation | beginner | nothing | – | – | ✓ |
| Assisted squat | squat | compound | beginner | nothing | – | ✓ | ✓ |
| Bodyweight Bulgarian split squat | lunge | compound, one side | intermediate | nothing | – | ✓ | ✓ |
| Shrimp squat | squat | compound, one side | advanced | nothing | – | ✓ | – |
| Pistol squat | squat | compound, one side | advanced | nothing | – | ✓ | ✓ |
| Bench press | horizontal_push | compound | intermediate | barbell + bench | ✓ | – | – |
| Dumbbell bench press | horizontal_push | compound | beginner | dumbbell + bench | ✓ | – | – |
| Chest press machine | horizontal_push | compound | beginner | machine | ✓ | – | – |
| Dip | horizontal_push | compound | intermediate | dip_bars | ✓ | ✓ | – |
| Push-up | horizontal_push | compound | beginner | nothing | – | ✓ | ✓ |
| Incline bench press | incline_push | compound | intermediate | barbell + bench | ✓ | – | – |
| Incline dumbbell press | incline_push | compound | beginner | dumbbell + bench | ✓ | – | – |
| Feet-elevated push-up | incline_push | compound | intermediate | nothing | – | – | – |
| Cable fly | chest_fly | isolation | beginner | cable | ✓ | – | – |
| Pec deck | chest_fly | isolation | beginner | machine | – | – | – |
| Dumbbell fly | chest_fly | isolation | beginner | dumbbell + bench | ✓ | – | – |
| Overhead press | vertical_push | compound | intermediate | barbell | ✓ | – | – |
| Dumbbell shoulder press | vertical_push | compound | beginner | dumbbell | ✓ | – | – |
| Shoulder press machine | vertical_push | compound | beginner | machine | ✓ | – | – |
| Pike push-up | vertical_push | compound | beginner | nothing | – | ✓ | – |
| Elevated pike push-up | vertical_push | compound | advanced | nothing | – | ✓ | ✓ |
| Lateral raise | lateral_raise | isolation | beginner | dumbbell | ✓ | – | – |
| Cable lateral raise | lateral_raise | isolation | beginner | cable | – | – | – |
| Face pull | rear_delt | isolation | beginner | cable | ✓ | ✓ | – |
| Reverse dumbbell fly | rear_delt | isolation | beginner | dumbbell | ✓ | – | – |
| Prone Y raise | rear_delt | isolation | beginner | nothing | – | – | ✓ |
| Reverse snow angel | rear_delt | isolation | beginner | nothing | – | – | ✓ |
| Triceps pushdown | triceps | isolation | beginner | cable | ✓ | – | – |
| Overhead triceps extension | triceps | isolation | beginner | dumbbell | ✓ | – | – |
| Skull crusher | triceps | isolation | advanced | barbell + bench | ✓ | – | – |
| Close-grip push-up | triceps | isolation | beginner | nothing | – | – | – |
| Bench dip | triceps | isolation | beginner | nothing | – | ✓ | ✓ |
| Incline push-up | horizontal_push | compound | beginner | nothing | – | ✓ | ✓ |
| Knee push-up | horizontal_push | compound | beginner | nothing | – | ✓ | – |
| Ring push-up | horizontal_push | compound | intermediate | rings | – | ✓ | ✓ |
| Archer push-up | horizontal_push | compound, one side | advanced | nothing | – | ✓ | – |
| Pseudo planche push-up | horizontal_push | compound | advanced | nothing | – | ✓ | ✓ |
| Negative dip | horizontal_push | compound | intermediate | dip_bars | – | ✓ | ✓ |
| Ring dip | horizontal_push | compound | advanced | rings | – | ✓ | – |
| Weighted dip | horizontal_push | compound | advanced | dip_bars + vest | – | ✓ | – |
| Wall handstand hold | vertical_push | compound | intermediate | nothing | – | ✓ | ✓ |
| Wall handstand push-up | vertical_push | compound | advanced | nothing | – | ✓ | – |
| Band pull-apart | rear_delt | isolation | beginner | bands | – | ✓ | – |
| Lat pulldown | vertical_pull | compound | beginner | cable | ✓ | – | – |
| Pull-up | vertical_pull | compound | intermediate | pullup_bar | ✓ | ✓ | – |
| Chin-up | vertical_pull | compound | intermediate | pullup_bar | – | ✓ | – |
| Dumbbell pullover | vertical_pull | compound | beginner | dumbbell + bench | ✓ | – | – |
| Barbell row | horizontal_pull | compound | intermediate | barbell | ✓ | – | – |
| Seated cable row | horizontal_pull | compound | beginner | cable | ✓ | – | – |
| One-arm dumbbell row | horizontal_pull | compound, one side | beginner | dumbbell | ✓ | – | – |
| Chest-supported row | horizontal_pull | compound | beginner | machine | ✓ | – | – |
| Inverted row | horizontal_pull | compound | beginner | nothing | – | ✓ | ✓ |
| Back extension | back_extension | isolation | beginner | machine | – | – | – |
| Superman | back_extension | isolation | beginner | nothing | – | – | – |
| Barbell curl | biceps | isolation | beginner | barbell | ✓ | – | – |
| Dumbbell curl | biceps | isolation | beginner | dumbbell | ✓ | – | – |
| Hammer curl | biceps | isolation | beginner | dumbbell | ✓ | – | – |
| Cable curl | biceps | isolation | beginner | cable | ✓ | – | – |
| Scapular pull-up | vertical_pull | compound | beginner | pullup_bar | – | ✓ | ✓ |
| Negative pull-up | vertical_pull | compound | beginner | pullup_bar | – | ✓ | ✓ |
| Band-assisted pull-up | vertical_pull | compound | beginner | pullup_bar + bands | – | ✓ | ✓ |
| Archer pull-up | vertical_pull | compound, one side | advanced | pullup_bar | – | ✓ | – |
| Weighted pull-up | vertical_pull | compound | advanced | pullup_bar + vest | – | ✓ | – |
| Ring row | horizontal_pull | compound | beginner | rings | – | ✓ | ✓ |
| Feet-elevated inverted row | horizontal_pull | compound | intermediate | nothing | – | ✓ | ✓ |
| Plank | core_brace | isolation | beginner | nothing | – | ✓ | – |
| Hollow hold | core_brace | isolation | intermediate | nothing | – | ✓ | – |
| Dead bug | core_brace | isolation | beginner | nothing | – | ✓ | – |
| Hanging leg raise | core_flexion | isolation | advanced | pullup_bar | – | ✓ | – |
| Cable crunch | core_flexion | isolation | beginner | cable | – | – | – |
| Lying leg raise | core_flexion | isolation | beginner | nothing | – | – | – |
| Crunch | core_flexion | isolation | beginner | nothing | – | – | – |
| Pallof press | core_rotation | isolation | beginner | cable | – | ✓ | – |
| Side plank | core_rotation | isolation | beginner | nothing | – | ✓ | – |
| Russian twist | core_rotation | isolation | beginner | nothing | – | – | – |
| Bicycle crunch | core_rotation | isolation | beginner | nothing | – | – | – |
| Hollow rock | core_brace | isolation | intermediate | nothing | – | ✓ | – |
| Hanging knee raise | core_flexion | isolation | beginner | pullup_bar | – | ✓ | – |
| Tuck L-sit | core_brace | isolation | intermediate | parallettes | – | ✓ | – |
| V-up | core_flexion | isolation | intermediate | nothing | – | ✓ | – |
| L-sit | core_brace | isolation | advanced | parallettes | – | ✓ | – |
| Toes-to-bar | core_flexion | isolation | advanced | pullup_bar | – | ✓ | – |
| Farmer's carry | carry | compound | beginner | dumbbell | – | ✓ | – |
