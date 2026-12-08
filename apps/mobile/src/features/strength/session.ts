import { exerciseByName } from "./library";
import { reconcile, type LoggedSet, type Plan, type PlanItem } from "./plan";

// The plan of the workout on screen: what was planned, brought in line with the sets actually logged.

export const EMPTY_PLAN: Plan = { title: "Gym workout", focus: null, items: [] };

/** How to show a logged set's exercise when the plan doesn't have it (library details when it's a known one). */
export function describeLogged(s: Pick<LoggedSet, "exercise" | "durationS" | "weightKg">): Omit<PlanItem, "id" | "sets" | "last" | "progressed"> {
  const e = exerciseByName(s.exercise);
  const measure = s.durationS != null ? "time" : "reps";
  return {
    exerciseId: e && e.measure === measure ? e.id : null,
    name: s.exercise,
    measure,
    loaded: e ? e.loaded || s.weightKg != null : measure === "reps",
    target: null,
    restS: 90,
  };
}

export function planOf(plan: Plan | null | undefined, logged: readonly LoggedSet[]): Plan {
  return reconcile(plan ?? EMPTY_PLAN, logged, describeLogged);
}
