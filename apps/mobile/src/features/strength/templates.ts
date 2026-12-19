import type { StrengthPrefsPayload } from "@squad-six/shared";
import { canDo, EXERCISES, type Exercise, type ExerciseLevel, type Kit, type Measure, type Method, type Pattern } from "./library";
import { climb } from "./ladder";
import { planSeconds, type LastTime, type NewId, type Plan, type PlanItem, type PlanSet } from "./plan";
import { fromKg, toKg, weightStep, type WeightUnit } from "./units";

// Suggested workouts. A session is a list of slots (movement patterns and the role they play); each slot
// gets the first exercise that suits the person: equipment they have, nothing their limitations rule out,
// their level, something they already do. Sets, reps and rest follow the guidance written up in
// docs/training-programming.md: multi-joint lifts first with fewer reps and longer rest, isolation work
// after with more reps and shorter rest; the goal moves the rep ranges, the level moves the sets.
// Weights come only from what the person lifted before (never invented).

/** The athlete's experience: beginner, intermediate or advanced (the same scale as exercise levels). */
export type Level = ExerciseLevel;
export type Goal = NonNullable<StrengthPrefsPayload["setup"]>["goal"];
export type Limitation = NonNullable<NonNullable<StrengthPrefsPayload["setup"]>["limitations"]>[number];
export type Role = "main" | "secondary" | "accessory";
export type Slot = { patterns: readonly Pattern[]; role: Role };

export type FocusGroup = "split" | "muscle" | "whole";
export type Focus = { id: string; label: string; group: FocusGroup; summary: string; slots: readonly Slot[] };

export const slot = (role: Role, ...patterns: Pattern[]): Slot => ({ role, patterns });
const s = slot;

export const FOCUS_GROUPS: readonly { id: FocusGroup; title: string }[] = [
  { id: "split", title: "Push, pull, legs" },
  { id: "whole", title: "Upper, lower, full body" },
  { id: "muscle", title: "One muscle group" },
];

export const FOCUSES: readonly Focus[] = [
  {
    id: "push",
    label: "Push day",
    group: "split",
    summary: "Chest, shoulders, triceps",
    slots: [s("main", "horizontal_push"), s("secondary", "vertical_push"), s("secondary", "incline_push"), s("accessory", "lateral_raise", "chest_fly"), s("accessory", "triceps")],
  },
  {
    id: "pull",
    label: "Pull day",
    group: "split",
    summary: "Back, biceps, rear shoulders",
    slots: [s("main", "vertical_pull", "horizontal_pull"), s("secondary", "horizontal_pull"), s("accessory", "rear_delt"), s("accessory", "biceps"), s("accessory", "biceps", "back_extension")],
  },
  {
    id: "legs",
    label: "Leg day",
    group: "split",
    summary: "Quads, hamstrings, glutes, calves",
    slots: [s("main", "squat"), s("secondary", "hinge"), s("secondary", "lunge"), s("accessory", "knee_flexion", "glute_bridge"), s("accessory", "calf")],
  },
  {
    id: "upper",
    label: "Upper body",
    group: "whole",
    summary: "Chest, back, shoulders, arms",
    slots: [s("main", "horizontal_push"), s("main", "horizontal_pull"), s("secondary", "vertical_push"), s("secondary", "vertical_pull", "horizontal_pull"), s("accessory", "biceps"), s("accessory", "triceps")],
  },
  {
    id: "lower",
    label: "Lower body",
    group: "whole",
    summary: "Legs, glutes and core",
    slots: [s("main", "squat"), s("main", "hinge"), s("secondary", "lunge"), s("accessory", "glute_bridge", "knee_flexion"), s("accessory", "calf"), s("accessory", "core_brace")],
  },
  {
    id: "full",
    label: "Full body",
    group: "whole",
    summary: "Every major muscle in one session",
    slots: [s("main", "squat"), s("main", "horizontal_push"), s("secondary", "horizontal_pull"), s("secondary", "hinge"), s("accessory", "vertical_push"), s("accessory", "core_brace")],
  },
  {
    id: "chest",
    label: "Chest",
    group: "muscle",
    summary: "Presses, flyes and push-ups",
    slots: [s("main", "horizontal_push"), s("secondary", "incline_push"), s("accessory", "chest_fly", "incline_push"), s("accessory", "horizontal_push"), s("accessory", "triceps")],
  },
  {
    id: "back",
    label: "Back",
    group: "muscle",
    summary: "Pulldowns, pull-ups and rows",
    slots: [s("main", "vertical_pull", "horizontal_pull"), s("secondary", "horizontal_pull"), s("secondary", "horizontal_pull", "vertical_pull"), s("accessory", "rear_delt"), s("accessory", "back_extension")],
  },
  {
    id: "shoulders",
    label: "Shoulders",
    group: "muscle",
    summary: "Presses and raises",
    slots: [s("main", "vertical_push"), s("secondary", "lateral_raise", "vertical_push"), s("accessory", "rear_delt"), s("accessory", "lateral_raise", "rear_delt")],
  },
  {
    id: "arms",
    label: "Arms",
    group: "muscle",
    summary: "Biceps and triceps",
    slots: [s("secondary", "biceps", "horizontal_pull"), s("secondary", "triceps"), s("accessory", "biceps", "vertical_pull"), s("accessory", "triceps")],
  },
  {
    id: "core",
    label: "Core & abs",
    group: "muscle",
    summary: "Holds, crunches and twists",
    slots: [s("accessory", "core_brace"), s("accessory", "core_flexion"), s("accessory", "core_rotation"), s("accessory", "core_flexion", "core_brace"), s("accessory", "carry", "core_rotation")],
  },
];

export const focusById = (id: string | null | undefined) => FOCUSES.find((f) => f.id === id);

export type Prescription = { sets: number; target: readonly [number, number]; restS: number };

const RANK: Record<Level, number> = { beginner: 0, intermediate: 1, advanced: 2 };
export const levelRank = (l: Level) => RANK[l];
const by = <T>(level: Level, beginner: T, intermediate: T, advanced: T) => [beginner, intermediate, advanced][RANK[level]];

type Ranges = Record<Role, readonly [number, number]>;
/** Rep ranges for loaded lifts, by goal (beginners start a little higher on the heaviest work). */
const LOADED: Record<Goal, { reps: Ranges; beginnerMain: readonly [number, number]; rest: Record<Role, number> }> = {
  strength: { reps: { main: [3, 5], secondary: [5, 8], accessory: [8, 12] }, beginnerMain: [5, 8], rest: { main: 180, secondary: 150, accessory: 75 } },
  athletic: { reps: { main: [3, 6], secondary: [6, 10], accessory: [8, 12] }, beginnerMain: [6, 8], rest: { main: 180, secondary: 120, accessory: 60 } },
  muscle: { reps: { main: [6, 10], secondary: [8, 12], accessory: [10, 15] }, beginnerMain: [8, 12], rest: { main: 150, secondary: 120, accessory: 75 } },
  general: { reps: { main: [8, 12], secondary: [10, 12], accessory: [12, 15] }, beginnerMain: [8, 12], rest: { main: 120, secondary: 90, accessory: 60 } },
  fat_loss: { reps: { main: [8, 12], secondary: [10, 15], accessory: [12, 20] }, beginnerMain: [10, 12], rest: { main: 90, secondary: 75, accessory: 45 } },
};

/** Sets per exercise: beginners need less to progress; more experienced lifters need more. */
const SETS: Record<Role, readonly [number, number, number]> = { main: [3, 4, 5], secondary: [3, 3, 4], accessory: [2, 3, 3] };

/** Sets, rep (or seconds) range and rest for an exercise in a role. */
export function prescribe(e: Pick<Exercise, "measure" | "loaded" | "hard">, role: Role, level: Level, goal: Goal = "muscle"): Prescription {
  const sets = by(level, ...SETS[role]);
  const short = goal === "fat_loss";
  if (e.measure === "time") return { sets: Math.min(sets, 3), target: by(level, [20, 30], [30, 45], [40, 60]), restS: short ? 30 : 45 };
  if (e.hard) return { sets: by(level, 3, 3, 4), target: by(level, [3, 6], [5, 8], [6, 10]), restS: short ? 90 : 120 };
  if (!e.loaded) {
    // Bodyweight: the reps climb until the next step of the ladder is the better choice.
    return role === "accessory"
      ? { sets, target: by(level, [10, 15], [12, 20], [15, 25]), restS: short ? 45 : 60 }
      : { sets, target: by(level, [6, 10], [8, 15], [10, 20]), restS: short ? 60 : 90 };
  }
  const g = LOADED[goal];
  const target = role === "main" && level === "beginner" ? g.beginnerMain : g.reps[role];
  return { sets, target, restS: g.rest[role] };
}

export type History = ReadonlyMap<string, LastTime>;
export const historyKey = (name: string) => name.trim().toLowerCase();

export type BuildContext = {
  level: Level;
  unit: WeightUnit;
  history: History;
  newId: NewId;
  goal?: Goal;
  limitations?: readonly Limitation[];
  /** Gym programs prefer loaded exercises; bodyweight fillers are for when nothing loaded fits. */
  method?: Method;
};

/**
 * A plan entry for a library exercise. Numbers start from last time when there is a last time: the same
 * reps (kept inside the range) and weight, one weight step up if every set reached the top of the range
 * (double progression). Without history the weight is left empty for the person to fill in.
 */
export function buildItem(e: Exercise, role: Role, ctx: BuildContext): PlanItem {
  const p = prescribe(e, role, ctx.level, ctx.goal);
  const last = ctx.history.get(historyKey(e.name)) ?? null;
  const [lo, hi] = p.target;
  const clamp = (v: number | null | undefined) => (v == null ? lo : Math.min(hi, Math.max(lo, v)));
  const value = (k: number, pick: (x: LastTime["sets"][number]) => number | null) => {
    const prev = last?.sets[Math.min(k, last.sets.length - 1)];
    return clamp(prev ? pick(prev) : null);
  };

  let weightKg: number | null = null;
  let progressed = false;
  if (e.loaded && last) {
    const weights = last.sets.map((x) => x.weightKg).filter((w): w is number => w != null);
    if (weights.length > 0) {
      const top = Math.max(...weights);
      const topSets = last.sets.filter((x) => x.weightKg === top);
      const amount = (x: LastTime["sets"][number]) => (e.measure === "time" ? x.seconds : x.reps) ?? 0;
      progressed = topSets.length >= Math.min(p.sets, last.sets.length) && topSets.every((x) => amount(x) >= hi);
      weightKg = progressed ? toKg(fromKg(top, ctx.unit) + weightStep(ctx.unit), ctx.unit) : top;
    }
  }

  const sets: PlanSet[] = Array.from({ length: p.sets }, (_, k) => ({
    id: ctx.newId(),
    // After moving up in weight, start again at the bottom of the range.
    reps: e.measure === "reps" ? (progressed ? lo : value(k, (x) => x.reps)) : null,
    seconds: e.measure === "time" ? (progressed ? lo : value(k, (x) => x.seconds)) : null,
    weightKg,
    doneId: null,
  }));

  return { id: ctx.newId(), exerciseId: e.id, name: e.name, measure: e.measure, loaded: e.loaded, target: p.target, restS: p.restS, last, progressed, sets };
}

/** An exercise the person typed in themselves: three empty sets to fill as they go. */
export function customItem(name: string, measure: Measure, ctx: Pick<BuildContext, "history" | "newId">): PlanItem {
  const last = ctx.history.get(historyKey(name)) ?? null;
  const prev = last?.sets[0];
  return {
    id: ctx.newId(),
    exerciseId: null,
    name: name.trim(),
    measure,
    loaded: measure === "reps",
    target: null,
    restS: 90,
    last,
    progressed: false,
    sets: Array.from({ length: 3 }, () => ({
      id: ctx.newId(),
      reps: measure === "reps" ? (prev?.reps ?? null) : null,
      seconds: measure === "time" ? (prev?.seconds ?? null) : null,
      weightKg: prev?.weightKg ?? null,
      doneId: null,
    })),
  };
}

/** The role an exercise plays when added by hand: compound lifts lead, the rest are accessories. */
export function roleFor(e: Exercise): Role {
  const big: Pattern[] = ["squat", "hinge", "horizontal_push", "vertical_push", "horizontal_pull", "vertical_pull", "incline_push", "lunge"];
  return big.includes(e.pattern) ? "secondary" : "accessory";
}

/**
 * Exercises each limitation leaves out. A product rule, not medical advice: these are the movements that
 * most often load that joint heavily or at end range; the setup screen says to see a professional for pain.
 */
const AVOID: Record<Limitation, ReadonlySet<string>> = {
  shoulder: new Set(["overhead_press", "db_shoulder_press", "shoulder_press_machine", "pike_push_up", "dip", "negative_dip", "ring_dip", "weighted_dip", "bench_dip", "wall_handstand_hold", "wall_handstand_push_up", "elevated_pike_push_up", "pseudo_planche_push_up", "skull_crusher", "db_pullover", "kettlebell_swing"]),
  elbow: new Set(["skull_crusher", "overhead_triceps_extension", "close_grip_push_up", "bench_dip", "dip", "ring_dip", "weighted_dip", "archer_pull_up", "archer_push_up", "pseudo_planche_push_up"]),
  wrist: new Set(["front_squat", "wall_handstand_hold", "wall_handstand_push_up", "pseudo_planche_push_up", "elevated_pike_push_up", "pike_push_up", "archer_push_up"]),
  lower_back: new Set(["deadlift", "back_squat", "barbell_row", "romanian_deadlift", "kettlebell_swing", "superman", "back_extension", "v_up", "russian_twist", "lying_leg_raise", "toes_to_bar"]),
  knee: new Set(["pistol_squat", "shrimp_squat", "walking_lunge", "bulgarian_split_squat", "bw_bulgarian_split_squat", "hack_squat", "leg_extension", "nordic_curl", "front_squat"]),
};

/** Every exercise id the limitations rule out (for checking the list against the library). */
export const avoidedIds = () => new Set(Object.values(AVOID).flatMap((ids) => [...ids]));

export const avoidedBy = (e: Pick<Exercise, "id">, limitations: readonly Limitation[] = []) => limitations.some((l) => AVOID[l].has(e.id));

/**
 * How well an exercise suits the athlete's level, lower is better: anything at or below their level fits
 * (0), except that on a bodyweight ladder the step at their level beats easier ones; one level above
 * comes last (3). Two levels above isn't offered at all. Ladders only matter in a bodyweight program: in a
 * gym a pull-up is simply a pull-up.
 */
/** An easy bodyweight move: in a gym it only fills a slot nothing loaded can (pull-ups and dips are real lifts). */
const filler = (e: Exercise) => !e.loaded && !e.hard;

function levelFit(e: Exercise, rank: number, ladders: boolean): number {
  const r = RANK[e.level];
  if (r > rank) return 3;
  return ladders && e.progression ? rank - r : 0;
}

/**
 * The best exercise for a slot, or undefined when nothing fits. In order: the slot's preferred pattern,
 * the athlete's level, loaded over bodyweight in a gym, then (for supporting work only) not one used
 * elsewhere this week so A and B days differ, something they already do, and the library's order
 * (classic lift first). Main lifts may repeat across the week: that is how they progress.
 */
export function pickExercise(
  patterns: readonly Pattern[],
  kit: Kit,
  ctx: Pick<BuildContext, "level" | "history" | "limitations" | "method">,
  taken: ReadonlySet<string>,
  usedElsewhere: ReadonlySet<string> = new Set(),
  role: Role = "accessory",
): Exercise | undefined {
  const rank = RANK[ctx.level];
  const vary = role !== "main";
  const gym = ctx.method === "gym";
  return EXERCISES.filter(
    (e) => patterns.includes(e.pattern) && canDo(e, kit) && !taken.has(e.id) && !avoidedBy(e, ctx.limitations) && RANK[e.level] - rank < 2,
  )
    .map((e, index) => ({ e, index }))
    .sort(
      (a, b) =>
        patterns.indexOf(a.e.pattern) - patterns.indexOf(b.e.pattern) ||
        levelFit(a.e, rank, !gym) - levelFit(b.e, rank, !gym) ||
        (gym ? Number(filler(a.e)) - Number(filler(b.e)) : 0) ||
        (vary ? Number(usedElsewhere.has(a.e.id)) - Number(usedElsewhere.has(b.e.id)) : 0) ||
        Number(!ctx.history.has(historyKey(a.e.name))) - Number(!ctx.history.has(historyKey(b.e.name))) ||
        a.index - b.index,
    )[0]?.e;
}

/** How many exercises a session holds at each level (the session length decides where in the range). */
export const EXERCISE_RANGE: Record<Level, readonly [number, number]> = { beginner: [4, 6], intermediate: [6, 8], advanced: [6, 10] };
/** Minutes kept for warming up, not counted in the sets. */
export const WARM_UP_MIN = 5;

/**
 * A session from its slots: each slot filled in turn, stopping once the next exercise would run past the
 * session's minutes (never below the level's minimum, never above its maximum).
 */
export function buildSession(
  title: string,
  focus: string | null,
  slots: readonly Slot[],
  kit: Kit,
  ctx: BuildContext,
  opts: {
    minutes?: number;
    usedElsewhere?: ReadonlySet<string>;
    extraSets?: (e: Exercise) => number;
    /** Leave this supporting exercise out (the week already has enough for its muscle). */
    skip?: (e: Exercise, sets: number) => boolean;
    /** Called for each exercise as it goes in. */
    added?: (e: Exercise, sets: number) => void;
  } = {},
): Plan {
  const [min, max] = EXERCISE_RANGE[ctx.level];
  const budget = opts.minutes ? (opts.minutes - WARM_UP_MIN) * 60 : Infinity;
  const taken = new Set<string>();
  const items: PlanItem[] = [];
  for (const slot of slots) {
    if (items.length >= max) break;
    const picked = pickExercise(slot.patterns, kit, ctx, taken, opts.usedElsewhere, slot.role);
    if (!picked) continue;
    // A bodyweight step the person has outgrown hands over to the next one on its ladder.
    const up = climb(picked, kit, ctx, taken);
    const e = up.exercise;
    let item = buildItem(e, slot.role, ctx);
    if (up.note) item = { ...item, ladderNote: up.note };
    const extra = opts.extraSets?.(e) ?? 0;
    if (extra > 0) item = { ...item, sets: [...item.sets, ...Array.from({ length: extra }, () => ({ ...item.sets[item.sets.length - 1], id: ctx.newId() }))] };
    if (items.length >= min && slot.role === "accessory" && opts.skip?.(e, item.sets.length)) continue;
    if (items.length >= min && planSeconds({ title, focus, items: [...items, item] }) > budget) break;
    taken.add(e.id);
    if (up.from) taken.add(picked.id);
    items.push(item);
    opts.added?.(e, item.sets.length);
  }
  return { title, focus, items };
}

/** A complete suggested workout for a focus, using only exercises the person's equipment allows. */
export function suggestWorkout(focus: Focus, kit: Kit, ctx: BuildContext, minutes?: number): Plan {
  return buildSession(focus.label, focus.id, focus.slots, kit, ctx, { minutes });
}

/** Without an answer from the setup: a beginner until a few gym workouts are logged, then intermediate. */
export function levelFromHistory(strengthSessions: number): Level {
  return strengthSessions >= 3 ? "intermediate" : "beginner";
}
