import type { GuidePlan, NewId } from "@/features/guide/model";
import type { Param } from "@/features/guide/templates";
import { activityInfo, type Activity } from "./machine";

// Quick start for activities that are mostly "go": run, walk, hike, ride. One tap starts; before it, two
// optional choices: where (outdoors with GPS, or indoors on a treadmill or trainer) and a goal (a
// distance, a time, or for outdoor runs a pace). A distance or time goal becomes a one-step guided
// plan, so the live screen shows what's left; a pace goal is shown against the average pace. All of it
// is phone-only guidance, never evidence: points still come from what was measured. Pure, unit-tested.

export const QUICK_START: ReadonlySet<Activity> = new Set(["run", "walk", "hike", "cycle"]);

/** Activities that can be done indoors, and what the two places are called. */
export const PLACES: Partial<Record<Activity, { outdoor: string; indoor: string }>> = {
  run: { outdoor: "Outdoor", indoor: "Treadmill" },
  walk: { outdoor: "Outdoor", indoor: "Treadmill" },
  cycle: { outdoor: "Outdoor", indoor: "Indoor" },
};

/** Whether the phone records GPS for this workout: outdoor activities that use it, never indoors. */
export const usesGps = (activity: Activity, indoor: boolean | undefined) => activityInfo(activity).gps && !(indoor && PLACES[activity]);

export type GoalKind = "open" | "distance" | "time" | "pace";

/** The goals that make sense here: distance and pace need GPS, so indoors offers time only. */
export function goalsFor(activity: Activity, indoor: boolean): GoalKind[] {
  if (!QUICK_START.has(activity)) return ["open"];
  if (!usesGps(activity, indoor)) return ["open", "time"];
  return activity === "run" ? ["open", "distance", "time", "pace"] : ["open", "distance", "time"];
}

export const GOAL_LABEL: Record<GoalKind, string> = { open: "No goal", distance: "Distance", time: "Time", pace: "Pace" };

/** The stepper for each goal, with a sensible start per activity. */
export function goalParam(activity: Activity, kind: Exclude<GoalKind, "open">): { param: Param; start: number } {
  switch (kind) {
    case "distance": {
      const start = activity === "cycle" ? 20_000 : activity === "hike" ? 8000 : activity === "walk" ? 3000 : 5000;
      const big = activity === "cycle";
      return { param: { key: "goal", label: "Distance", kind: "distance", min: big ? 5000 : 1000, max: big ? 300_000 : 100_000, step: big ? 5000 : 500 }, start };
    }
    case "time":
      return { param: { key: "goal", label: "Time", kind: "minutes", min: 5, max: 600, step: 5 }, start: activity === "hike" ? 90 : activity === "cycle" ? 45 : 30 };
    case "pace":
      return { param: { key: "goal", label: "Pace", kind: "pace", min: 180, max: 900, step: 5 }, start: 360 };
  }
}

const NOUN: Partial<Record<Activity, string>> = { run: "run", walk: "walk", hike: "hike", cycle: "ride" };

/** A distance or time goal as a one-step plan (the live screen counts it down); null otherwise. */
export function goalPlan(activity: Activity, kind: GoalKind, value: number, newId: NewId, title: string): GuidePlan | null {
  if (kind !== "distance" && kind !== "time") return null;
  const noun = NOUN[activity] ?? "session";
  const step =
    kind === "distance"
      ? { id: newId(), kind: "work" as const, label: `Goal: ${noun}`, target: { kind: "distance" as const, meters: Math.round(value) } }
      : { id: newId(), kind: "work" as const, label: `Goal: ${noun}`, target: { kind: "time" as const, seconds: Math.round(value * 60) } };
  return { title, activity, templateId: null, values: null, moves: null, steps: [step] };
}

/** "On pace": average pace against the goal, both in seconds per km. Null until there's enough to say. */
export function paceStatus(goalSecPerKm: number, distanceM: number | null, activeSec: number): { aheadS: number } | null {
  if (distanceM == null || distanceM < 200 || activeSec < 60) return null;
  const avg = activeSec / (distanceM / 1000);
  return { aheadS: Math.round(goalSecPerKm - avg) };
}
