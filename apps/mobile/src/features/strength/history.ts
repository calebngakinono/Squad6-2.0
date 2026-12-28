import { exerciseByName, type Muscle } from "./library";
import type { LastTime, Plan, PlanItem } from "./plan";
import { EMPTY_PLAN } from "./session";
import { buildItem, historyKey, roleFor, type BuildContext, type History } from "./templates";

// The person's own logged sets, read back from the server, turned into "last time" per exercise and a
// list of past strength workouts (for "repeat last workout"). Pure, so it is unit-tested.

export type LoggedRow = {
  id: string;
  session_id: string;
  exercise: string;
  reps: number | null;
  duration_s: number | null;
  weight_kg: number | null;
  effective_at: string;
};

export type PastWorkout = { sessionId: string; at: number; exercises: { name: string; sets: LastTime["sets"] }[] };

export function summarize(rows: readonly LoggedRow[]): { history: History; workouts: PastWorkout[] } {
  // Years of sets go through here when the app opens, so each time and name is read once.
  const ordered = rows.map((r) => ({ r, at: Date.parse(r.effective_at) })).sort((a, b) => a.at - b.at);
  type Session = { workout: PastWorkout; done: Map<string, PastWorkout["exercises"][number]> };
  const bySession = new Map<string, Session>();
  for (const { r, at } of ordered) {
    const s: Session = bySession.get(r.session_id) ?? { workout: { sessionId: r.session_id, at, exercises: [] }, done: new Map() };
    bySession.set(r.session_id, s);
    s.workout.at = at; // the last set's time
    const key = historyKey(r.exercise);
    let ex = s.done.get(key);
    if (!ex) {
      ex = { name: r.exercise.trim(), sets: [] };
      s.done.set(key, ex);
      s.workout.exercises.push(ex);
    }
    ex.sets.push({ reps: r.reps, seconds: r.duration_s, weightKg: r.weight_kg == null ? null : Number(r.weight_kg) });
  }
  const workouts = [...bySession.values()].map((s) => s.workout).sort((a, b) => b.at - a.at);
  const history = new Map<string, LastTime>();
  for (const w of workouts) {
    for (const e of w.exercises) {
      const key = historyKey(e.name);
      const last = history.get(key);
      if (!last) history.set(key, { at: w.at, sets: e.sets });
      else if (!last.before) history.set(key, { ...last, before: { at: w.at, sets: e.sets } });
    }
  }
  return { history, workouts };
}

/** Sets as the server hands them out: at most a page of them, newest first, from the latest or from a time back. */
type ReadPage = (from?: string) => Promise<LoggedRow[]>;

/**
 * Every set ever logged, newest first. `saved` is all of them as this phone last knew, so one page usually does. It
 * reads on when there is no such copy, or when so much is new that something could be missing in between.
 */
export async function readAllRows(read: ReadPage, page: number, saved: readonly LoggedRow[] | null, soFar?: (rows: LoggedRow[]) => void): Promise<LoggedRow[]> {
  let rows = await read();
  let more = rows.length >= page;
  if (!more) return rows;
  const known = new Set(rows.map((r) => r.id));
  const oldest = Date.parse(rows[rows.length - 1].effective_at);
  const older = saved?.filter((r) => !known.has(r.id) && Date.parse(r.effective_at) <= oldest);
  if (saved && older && older.length < saved.length) return [...rows, ...older];
  soFar?.(rows);
  while (more) {
    // From the last one's own time on, not after it: sets sent in together can share a time.
    const next = await read(rows[rows.length - 1].effective_at);
    const unseen = next.filter((r) => !known.has(r.id));
    unseen.forEach((r) => known.add(r.id));
    rows = [...rows, ...unseen];
    more = next.length >= page && unseen.length > 0;
  }
  return rows;
}

const AREA: Record<Muscle, "push" | "pull" | "legs" | "core"> = {
  chest: "push",
  shoulders: "push",
  triceps: "push",
  back: "pull",
  biceps: "pull",
  quads: "legs",
  hamstrings: "legs",
  glutes: "legs",
  calves: "legs",
  core: "core",
};

/**
 * What a past workout was, from the sets logged in it: "Full body", "Upper body", "Push", "Pull", "Legs", "Core", or its
 * one exercise. Null when most of it is exercises the library doesn't have.
 */
export function trainedName(w: Pick<PastWorkout, "exercises">): string | null {
  if (w.exercises.length === 1) return exerciseByName(w.exercises[0].name)?.name ?? w.exercises[0].name;
  const sets = { push: 0, pull: 0, legs: 0, core: 0 };
  let all = 0;
  for (const e of w.exercises) {
    const muscle = exerciseByName(e.name)?.muscles[0];
    all += e.sets.length;
    if (muscle) sets[AREA[muscle]] += e.sets.length;
  }
  const upper = sets.push + sets.pull;
  const moved = upper + sets.legs;
  if (all === 0 || (moved + sets.core) * 2 < all) return null;
  if (moved === 0) return "Core";
  if (sets.legs >= moved * 0.7) return "Legs";
  if (sets.legs > moved * 0.15) return "Full body";
  return sets.push >= upper * 0.8 ? "Push" : sets.pull >= upper * 0.8 ? "Pull" : "Upper body";
}

/** What a finished workout is called: its plan's own name, or what was trained in one that had no plan. */
export const finishedName = (plan: { title: string; items: PastWorkout["exercises"] }): string =>
  (plan.title === EMPTY_PLAN.title && trainedName({ exercises: plan.items })) || plan.title;

/** A past workout as a plan to do again: same exercises in the same order, numbers from last time. */
export function repeatPlan(w: PastWorkout, ctx: BuildContext): Plan {
  const items: PlanItem[] = w.exercises.map((e) => {
    const lib = exerciseByName(e.name);
    const measure = e.sets.some((s) => s.seconds != null) ? "time" : "reps";
    const last: LastTime = { at: w.at, sets: e.sets };
    const base = lib && lib.measure === measure ? buildItem(lib, roleFor(lib), { ...ctx, history: new Map([[historyKey(e.name), last]]) }) : null;
    return {
      id: ctx.newId(),
      exerciseId: base?.exerciseId ?? null,
      name: e.name,
      measure,
      loaded: base?.loaded ?? e.sets.some((s) => s.weightKg != null),
      target: base?.target ?? null,
      restS: base?.restS ?? 90,
      last,
      progressed: false,
      // Exactly what was done last time: same number of sets, same numbers.
      sets: e.sets.map((s) => ({ id: ctx.newId(), reps: s.reps, seconds: s.seconds, weightKg: s.weightKg, doneId: null })),
    };
  });
  return { title: trainedName(w) ?? "Same again", focus: null, items };
}
