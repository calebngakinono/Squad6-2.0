import type { Moment } from "@/features/strength/live/moment";
import { progressLine, setOf } from "@/features/strength/lines";
import { nextSet, type Plan } from "@/features/strength/plan";

type About = {
  moment: Moment | null;
  /** Null for a workout without sets: it can only come from an older version of the app. */
  plan: Plan | null;
  /** The exercise the person is on. */
  current?: string | null;
  /** What the workout is called. */
  name: string;
};

/**
 * What the bar above the tabs says. The exercise stays in the first line through a set, its rest and the end of that, so
 * only the small line and the clock beside it change. Pure, so it is unit-tested.
 */
export function barWords({ moment, plan, current, name }: About): { title: string; detail: string } {
  const next = plan && nextSet(plan, current);
  const title = next?.item.name ?? (plan && plan.items.length > 0 ? progressLine(plan) : name);
  if (moment === "paused") return { title, detail: "Paused" };
  if (!plan) return { title, detail: "In progress" };
  if (!next) return { title, detail: moment === "empty" ? "No exercises yet" : "Finish when you're ready" };
  const set = setOf(next);
  return { title, detail: moment === "rest" ? `Rest, then ${set}` : `S${set.slice(1)}` };
}
