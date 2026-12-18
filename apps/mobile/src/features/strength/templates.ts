import { canDo, EXERCISES, type Exercise, type Kit, type Measure, type Pattern } from "./library";
import type { LastTime, NewId, Plan, PlanItem, PlanSet } from "./plan";
import { fromKg, toKg, weightStep, type WeightUnit } from "./units";

// Suggested workouts. Each training focus is a list of slots (a movement pattern and its role); the
// suggestion fills each slot with the first exercise the person can do with their equipment. Sets,
// reps and rest follow common strength-training guidance: the big lift first with fewer reps and
// longer rest, smaller isolation work after it with more reps and shorter rest. Beginners get a
// little less volume. Weights come only from what the person lifted before (never invented).

export type Level = "new" | "experienced";
/**
 * What the person is training for. It changes the numbers, not the exercises: strength means fewer,
 * heavier reps on the big lifts with longer rest; endurance means more reps and shorter rest; muscle and
 * general fitness use the standard ranges.
 */
export type Goal = "muscle" | "strength" | "general" | "endurance";
export type Role = "main" | "secondary" | "accessory";
type Slot = { patterns: readonly Pattern[]; role: Role };

export type FocusGroup = "split" | "muscle" | "whole";
export type Focus = { id: string; label: string; group: FocusGroup; summary: string; slots: readonly Slot[] };

const s = (role: Role, ...patterns: Pattern[]): Slot => ({ role, patterns });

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

/** Sets, rep (or seconds) range and rest for an exercise in a role. */
export function prescribe(e: Pick<Exercise, "measure" | "loaded" | "hard">, role: Role, level: Level, goal: Goal = "muscle"): Prescription {
  const n = level === "new";
  if (goal === "strength" && e.loaded && e.measure === "reps") {
    if (role === "main") return n ? { sets: 3, target: [5, 8], restS: 150 } : { sets: 5, target: [3, 5], restS: 180 };
    if (role === "secondary") return n ? { sets: 3, target: [8, 10], restS: 120 } : { sets: 4, target: [5, 8], restS: 150 };
  }
  if (goal === "endurance" && !e.hard) {
    if (e.measure === "time") return { sets: 3, target: n ? [30, 40] : [45, 60], restS: 30 };
    if (role === "accessory") return { sets: n ? 2 : 3, target: n ? [12, 15] : [15, 20], restS: 45 };
    return { sets: 3, target: [12, 15], restS: 60 };
  }
  if (e.measure === "time") return { sets: 3, target: n ? [20, 30] : [30, 45], restS: 45 };
  if (e.hard) return { sets: 3, target: n ? [3, 6] : [5, 10], restS: 120 };
  if (!e.loaded) {
    return role === "accessory"
      ? { sets: n ? 2 : 3, target: n ? [10, 15] : [12, 20], restS: 60 }
      : { sets: 3, target: n ? [6, 10] : [10, 15], restS: 90 };
  }
  switch (role) {
    case "main":
      return n ? { sets: 3, target: [8, 10], restS: 120 } : { sets: 4, target: [6, 8], restS: 150 };
    case "secondary":
      return n ? { sets: 3, target: [10, 12], restS: 90 } : { sets: 3, target: [8, 10], restS: 120 };
    case "accessory":
      return n ? { sets: 2, target: [12, 15], restS: 60 } : { sets: 3, target: [10, 15], restS: 75 };
  }
}

export type History = ReadonlyMap<string, LastTime>;
export const historyKey = (name: string) => name.trim().toLowerCase();

export type BuildContext = { level: Level; unit: WeightUnit; history: History; newId: NewId; goal?: Goal };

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

const MAX_FOR_NEW = 5;

/** A complete suggested workout for a focus, using only exercises the person's equipment allows. */
export function suggestWorkout(focus: Focus, kit: Kit, ctx: BuildContext): Plan {
  const chosen: Exercise[] = [];
  const roles: Role[] = [];
  for (const slot of focus.slots) {
    const candidates = EXERCISES.filter((e) => slot.patterns.includes(e.pattern) && canDo(e, kit) && !chosen.includes(e))
      .map((e, index) => ({ e, index }))
      .sort(
        (a, b) =>
          slot.patterns.indexOf(a.e.pattern) - slot.patterns.indexOf(b.e.pattern) ||
          // Beginners get the easier option when there is one.
          (ctx.level === "new" ? Number(a.e.level === "advanced") - Number(b.e.level === "advanced") : 0) ||
          // Something the person already does beats something new.
          Number(!ctx.history.has(historyKey(a.e.name))) - Number(!ctx.history.has(historyKey(b.e.name))) ||
          a.index - b.index,
      );
    if (candidates[0]) {
      chosen.push(candidates[0].e);
      roles.push(slot.role);
    }
  }
  const count = ctx.level === "new" ? Math.min(MAX_FOR_NEW, chosen.length) : chosen.length;
  return { title: focus.label, focus: focus.id, items: chosen.slice(0, count).map((e, k) => buildItem(e, roles[k], ctx)) };
}

/** Experienced once someone has logged a few strength workouts; until then, beginner volume. */
export function levelFromHistory(strengthSessions: number): Level {
  return strengthSessions >= 3 ? "experienced" : "new";
}
