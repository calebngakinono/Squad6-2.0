import { andList } from "@squad-six/shared";
import type { Measure } from "./library";

// A strength plan: the exercises and sets someone intends to do, with the numbers they expect to use.
// It lives only on the phone. A set becomes real when the person marks it done: that logs a set to the
// server (the evidence used for points), and `doneId` links the plan set to it. Nothing in a plan
// (targets, suggested weights) is ever sent or counted on its own. Every function here is pure.

export type PlanSet = {
  id: string;
  reps: number | null;
  seconds: number | null;
  weightKg: number | null;
  /** The logged set (LocalSet id) once done; null while it is only planned. */
  doneId: string | null;
};

/** What the person did for this exercise last time, for the "last time" line and weight suggestions. */
export type LoggedSets = { at: number; sets: { reps: number | null; seconds: number | null; weightKg: number | null }[] };
/** What the person did for this exercise last time, and the time before (to tell a bad day from a pattern). */
export type LastTime = LoggedSets & { before?: LoggedSets };

/** Why today's numbers or exercise differ from the usual: in full, and in a few words for a list. up: moved on; down: eased off. */
export type Coach = {
  text: string;
  short?: string;
  tone: "up" | "down" | "info";
  /** The planned weight it is about, if it is about one. */
  kg?: number;
};

export type PlanItem = {
  id: string;
  /** Library exercise, or null for one the person typed in. */
  exerciseId: string | null;
  name: string;
  measure: Measure;
  /** Shows a weight field. */
  loaded: boolean;
  /** Suggested range (reps, or seconds for a hold); null for exercises the person added without one. */
  target: readonly [number, number] | null;
  /** Suggested rest after each set, in seconds. */
  restS: number;
  last: LastTime | null;
  /** The weight was raised from last time because every set reached the top of the range. */
  progressed: boolean;
  /** Why this exercise or its numbers changed ("Moved up from…", "Lighter today…"); absent when nothing did. */
  coach?: Coach[];
  sets: PlanSet[];
};

export type Plan = { title: string; focus: string | null; items: PlanItem[] };

export type NewId = () => string;

/** The set's values, or why they can't be logged. */
export function setProblem(item: Pick<PlanItem, "measure">, s: Pick<PlanSet, "reps" | "seconds" | "weightKg">): string | null {
  if (item.measure === "time") {
    if (s.seconds == null || !Number.isInteger(s.seconds) || s.seconds < 1 || s.seconds > 3600) return "Enter the seconds you held it (1 to 3600).";
  } else if (s.reps == null || !Number.isInteger(s.reps) || s.reps < 1 || s.reps > 100) {
    return "Enter your reps (1 to 100).";
  }
  if (s.weightKg != null && (!Number.isFinite(s.weightKg) || s.weightKg < 0 || s.weightKg > 500)) return "Weight must be between 0 and 500 kg.";
  return null;
}

const mapItem = (plan: Plan, itemId: string, fn: (item: PlanItem) => PlanItem): Plan => ({
  ...plan,
  items: plan.items.map((i) => (i.id === itemId ? fn(i) : i)),
});

export const isDone = (s: PlanSet) => s.doneId !== null;
export const doneCount = (item: PlanItem) => item.sets.filter(isDone).length;
/** Has sets, and every one of them is logged. */
export const isFinished = (item: PlanItem) => item.sets.length > 0 && item.sets.every(isDone);

/** A set that is still to do: its exercise, and which of its sets it is. */
export type NextSet = { item: PlanItem; index: number };

/**
 * The set to do next: the rest of the exercise the person went to (`current`), then the first one not done in the order of
 * the plan, which brings back an exercise they skipped because its machine was taken. Null when every set is done.
 */
export function nextSet(plan: Plan, current?: string | null): NextSet | null {
  for (const item of [...plan.items.filter((i) => i.id === current), ...plan.items]) {
    const index = item.sets.findIndex((s) => !isDone(s));
    if (index >= 0) return { item, index };
  }
  return null;
}

/** Only what was done, for the summary after the finish. */
export const donePart = (plan: Plan): Plan => ({
  ...plan,
  items: plan.items.map((i) => ({ ...i, sets: i.sets.filter(isDone) })).filter((i) => i.sets.length > 0),
});

export function addItem(plan: Plan, item: PlanItem): Plan {
  return { ...plan, items: [...plan.items, item] };
}

/** Removes an exercise. Sets already done stay (they were logged): only the planned ones go. */
export function removeItem(plan: Plan, itemId: string): Plan {
  return {
    ...plan,
    items: plan.items.flatMap((i) => {
      if (i.id !== itemId) return [i];
      const done = i.sets.filter(isDone);
      return done.length > 0 ? [{ ...i, sets: done }] : [];
    }),
  };
}

export function moveItem(plan: Plan, itemId: string, by: -1 | 1): Plan {
  const from = plan.items.findIndex((i) => i.id === itemId);
  const to = from + by;
  if (from < 0 || to < 0 || to >= plan.items.length) return plan;
  const items = [...plan.items];
  [items[from], items[to]] = [items[to], items[from]];
  return { ...plan, items };
}

/**
 * Swaps an exercise for another, keeping the number of sets. If some sets are already done, those stay
 * under the old exercise (that is what was lifted) and the new one takes the remaining sets right after it.
 */
export function replaceItem(plan: Plan, itemId: string, next: PlanItem, newId: NewId): Plan {
  return {
    ...plan,
    items: plan.items.flatMap((i) => {
      if (i.id !== itemId) return [i];
      const done = i.sets.filter(isDone);
      const remaining = Math.max(1, i.sets.length - done.length);
      const fresh = { ...next, sets: resize(next.sets, remaining, newId) };
      return done.length > 0 ? [{ ...i, sets: done }, fresh] : [fresh];
    }),
  };
}

function resize(sets: PlanSet[], count: number, newId: NewId): PlanSet[] {
  if (sets.length >= count) return sets.slice(0, count);
  const last = sets[sets.length - 1] ?? { id: "", reps: null, seconds: null, weightKg: null, doneId: null };
  return [...sets, ...Array.from({ length: count - sets.length }, () => ({ ...last, id: newId(), doneId: null }))];
}

/** Adds a set like the last one (same reps and weight), ready to edit. */
export function addSet(plan: Plan, itemId: string, newId: NewId): Plan {
  return mapItem(plan, itemId, (i) => {
    const last = i.sets[i.sets.length - 1];
    const set: PlanSet = last
      ? { id: newId(), reps: last.reps, seconds: last.seconds, weightKg: last.weightKg, doneId: null }
      : { id: newId(), reps: i.measure === "reps" ? (i.target?.[0] ?? null) : null, seconds: i.measure === "time" ? (i.target?.[0] ?? null) : null, weightKg: null, doneId: null };
    return { ...i, sets: [...i.sets, set] };
  });
}

/** Removes a planned set. A done set can't be removed here: undo it first (that removes the logged set). */
export function removeSet(plan: Plan, itemId: string, setId: string): Plan {
  return mapItem(plan, itemId, (i) => ({ ...i, sets: i.sets.filter((s) => s.id !== setId || isDone(s)) }));
}

/** New numbers for a set. */
export type SetPatch = Partial<Pick<PlanSet, "reps" | "seconds" | "weightKg">> & {
  /** The sets that take the new weight too (`setsFollowing`). */
  follow?: readonly string[];
};

/**
 * The sets after this one, not done yet, at the same weight: a new weight goes to them too, because people change weight
 * once. Asked when someone starts typing, so a number passed on the way ("1", "10", "105") never picks up another set.
 */
export function setsFollowing(item: Pick<PlanItem, "sets">, setId: string): string[] {
  const index = item.sets.findIndex((s) => s.id === setId);
  if (index < 0) return [];
  return item.sets.filter((s, k) => k > index && !isDone(s) && s.weightKg === item.sets[index].weightKg).map((s) => s.id);
}

export function updateSet(plan: Plan, itemId: string, setId: string, { follow = [], ...values }: SetPatch): Plan {
  return mapItem(plan, itemId, (i) => ({
    ...i,
    sets: i.sets.map((s) => {
      if (s.id === setId) return { ...s, ...values };
      if (values.weightKg !== undefined && follow.includes(s.id) && !isDone(s)) return { ...s, weightKg: values.weightKg };
      return s;
    }),
  }));
}

export function markDone(plan: Plan, itemId: string, setId: string, doneId: string | null): Plan {
  return mapItem(plan, itemId, (i) => ({ ...i, sets: i.sets.map((s) => (s.id === setId ? { ...s, doneId } : s)) }));
}

export type LoggedSet = { id: string; exercise: string; reps: number | null; durationS: number | null; weightKg: number | null; deleted: boolean };

/**
 * Brings a plan in line with the sets actually logged. A logged set that the plan doesn't know about
 * (a workout recovered from the server on another phone, or from before plans existed) is added under
 * its exercise; a plan set whose logged set was removed goes back to planned.
 */
export function reconcile(plan: Plan, logged: readonly LoggedSet[], describe: (set: LoggedSet) => Omit<PlanItem, "id" | "sets" | "last" | "progressed">): Plan {
  const live = new Map(logged.filter((s) => !s.deleted).map((s) => [s.id, s]));
  let items = plan.items.map((i) => ({ ...i, sets: i.sets.map((s) => (s.doneId && !live.has(s.doneId) ? { ...s, doneId: null } : s)) }));
  const known = new Set(items.flatMap((i) => i.sets.map((s) => s.doneId)).filter(Boolean));
  for (const s of live.values()) {
    if (known.has(s.id)) continue;
    const set: PlanSet = { id: `logged-${s.id}`, reps: s.reps, seconds: s.durationS, weightKg: s.weightKg, doneId: s.id };
    const at = items.findIndex((i) => i.name.toLowerCase() === s.exercise.toLowerCase());
    if (at >= 0) {
      // After the last done set of that exercise, so the order matches what happened.
      const sets = [...items[at].sets];
      const lastDone = sets.map(isDone).lastIndexOf(true);
      sets.splice(lastDone + 1, 0, set);
      items = items.map((i, k) => (k === at ? { ...i, sets } : i));
    } else {
      items = [...items, { ...describe(s), id: `logged-${s.id}`, last: null, progressed: false, sets: [set] }];
    }
  }
  return { ...plan, items };
}

/**
 * The plan as a reusable routine: same exercises, sets and numbers, nothing done. What was said about its numbers when it
 * was planned doesn't apply any more; `lastOf` gives each exercise the last time as it is now.
 */
export function asRoutine(plan: Plan, newId: NewId, lastOf: (name: string) => PlanItem["last"] = () => null): Plan {
  return {
    ...plan,
    items: plan.items.map(({ coach: _coach, ...i }) => ({
      ...i,
      id: newId(),
      last: lastOf(i.name),
      progressed: false,
      sets: i.sets.map((s) => ({ ...s, id: newId(), doneId: null })),
    })),
  };
}

const WORK_S = 40; // a typical working set, for the time estimate

/** Work plus rest, in seconds: a rough length for fitting a session to its minutes. */
export const planSeconds = (plan: Plan): number =>
  plan.items.reduce((sum, i) => sum + i.sets.reduce((t, s) => t + (i.measure === "time" ? (s.seconds ?? WORK_S) : WORK_S) + i.restS, 0), 0);

/** Rough length in minutes (work plus rest), rounded to 5. Shown as "about". */
export function estimateMinutes(plan: Plan): number {
  return Math.max(5, Math.round(planSeconds(plan) / 60 / 5) * 5);
}

/** Exercise names keep their capital inside a sentence only when it belongs to them (Romanian deadlift, L-sit). */
const inSentence = (name: string) => (/^(Bulgarian|Nordic|Pallof|Romanian|Russian)\b|^.[A-Z-]/.test(name) ? name : name.charAt(0).toLowerCase() + name.slice(1));

/** What a session holds, in a line: "Goblet squat, dumbbell bench press and 4 more". */
export function sessionLine(exercises: readonly { name: string }[]): string {
  const names = exercises.map((e, k) => (k === 0 ? e.name : inSentence(e.name)));
  return andList(names.length > 3 ? [...names.slice(0, 2), `${names.length - 2} more`] : names);
}

export const setCount = (plan: Plan) => plan.items.reduce((n, i) => n + i.sets.length, 0);

/** Puts the exercises in this order (ids from the plan). Unknown ids are ignored; missing ones keep their place at the end. */
export function reorderItems(plan: Plan, ids: readonly string[]): Plan {
  const byId = new Map(plan.items.map((i) => [i.id, i]));
  const ordered = ids.map((id) => byId.get(id)).filter((i): i is PlanItem => !!i);
  const seen = new Set(ordered.map((i) => i.id));
  return { ...plan, items: [...ordered, ...plan.items.filter((i) => !seen.has(i.id))] };
}

/** Moves one id to a new index in a list (for dragging). */
export function moveTo<T>(list: readonly T[], from: number, to: number): T[] {
  const out = [...list];
  if (from < 0 || from >= out.length) return out;
  const [x] = out.splice(from, 1);
  out.splice(Math.max(0, Math.min(out.length, to)), 0, x);
  return out;
}
