import type { NextSet, Plan } from "../plan";
import type { restPhase } from "../rest";

/** What a live workout is about right now, when that is not the set to do: a rest and its end, a timed set, a pause, everything done, or no exercises yet. */
export type Moment = "rest" | "go" | "hold" | "paused" | "done" | "empty";

type Now = { running: boolean; plan: Plan; next: NextSet | null; rest: ReturnType<typeof restPhase>; /** A timed set is being done. */ holding?: boolean };

/** Null while there is a set to do. Pure, so it is unit-tested. */
export function momentOf({ running, plan, next, rest, holding = false }: Now): Moment | null {
  if (!running) return "paused";
  if (plan.items.length === 0) return "empty";
  if (!next) return "done";
  if (holding) return "hold";
  return rest === "running" ? "rest" : rest === "over" ? "go" : null;
}
