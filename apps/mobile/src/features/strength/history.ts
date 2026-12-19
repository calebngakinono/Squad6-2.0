import { exerciseByName } from "./library";
import type { LastTime, Plan, PlanItem } from "./plan";
import { buildItem, historyKey, roleFor, type BuildContext, type History } from "./templates";

// The person's own logged sets, read back from the server, turned into "last time" per exercise and a
// list of past strength workouts (for "repeat last workout"). Pure, so it is unit-tested.

export type LoggedRow = {
  session_id: string;
  exercise: string;
  reps: number | null;
  duration_s: number | null;
  weight_kg: number | null;
  effective_at: string;
};

export type PastWorkout = { sessionId: string; at: number; exercises: { name: string; sets: LastTime["sets"] }[] };

export function summarize(rows: readonly LoggedRow[]): { history: History; workouts: PastWorkout[] } {
  const ordered = [...rows].sort((a, b) => Date.parse(a.effective_at) - Date.parse(b.effective_at));
  const bySession = new Map<string, PastWorkout>();
  for (const r of ordered) {
    const at = Date.parse(r.effective_at);
    const w = bySession.get(r.session_id) ?? { sessionId: r.session_id, at, exercises: [] };
    w.at = at; // the last set's time
    const name = r.exercise.trim();
    let ex = w.exercises.find((e) => historyKey(e.name) === historyKey(name));
    if (!ex) {
      ex = { name, sets: [] };
      w.exercises.push(ex);
    }
    ex.sets.push({ reps: r.reps, seconds: r.duration_s, weightKg: r.weight_kg == null ? null : Number(r.weight_kg) });
    bySession.set(r.session_id, w);
  }
  const workouts = [...bySession.values()].sort((a, b) => b.at - a.at);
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
  return { title: "Last workout again", focus: null, items };
}
