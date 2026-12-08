import type { Activity } from "@/features/workout/machine";

// A guided plan for runs, walks, hikes, rides, swims, HIIT, indoor cardio and yoga: a list of steps
// ("Warm up 10 min", "Fast 400 m", "Downward dog 45 s"). Like a strength plan, it lives only on the
// phone and is never evidence or points: the workout is still measured by the timer, GPS, steps and
// Apple Health exactly as before. Steps move on by themselves (time from the workout timer, distance
// from phone GPS) or when the person taps Next. Everything here is pure, so it is unit-tested.

export type GuideTarget = { kind: "time"; seconds: number } | { kind: "distance"; meters: number } | { kind: "open" };
export type StepKind = "warmup" | "work" | "easy" | "rest" | "cooldown";
export type GuideStep = { id: string; kind: StepKind; label: string; target: GuideTarget };

export type GuidePlan = {
  title: string;
  activity: Activity;
  /** The template it came from and its settings; null once the steps were edited one by one (custom). */
  templateId: string | null;
  values: Record<string, number> | null;
  /** Exercises or poses, for circuits and flows (HIIT, yoga). */
  moves: string[] | null;
  steps: GuideStep[];
};

/** Where each reached step began, in active seconds and GPS metres. The first mark is the start. */
export type Mark = { index: number; sec: number; m: number };

export type NewId = () => string;

const targetOf = (s: GuideStep) => s.target;

/**
 * Moves through steps that are complete by now. Time steps end exactly at their length (so a step
 * finished while the phone was locked lands at the right second). Distance steps end once GPS has
 * covered them, when distance is measured; otherwise (a swim) they wait for Next.
 */
export function advance(steps: readonly GuideStep[], marks: readonly Mark[], activeSec: number, distM: number | null): Mark[] {
  const out = [...marks];
  for (;;) {
    const last = out[out.length - 1];
    if (!last || last.index >= steps.length) return out;
    const t = targetOf(steps[last.index]);
    if (t.kind === "time" && activeSec - last.sec >= t.seconds) {
      out.push({ index: last.index + 1, sec: last.sec + t.seconds, m: distM ?? last.m });
    } else if (t.kind === "distance" && distM !== null && distM - last.m >= t.meters) {
      out.push({ index: last.index + 1, sec: activeSec, m: last.m + t.meters });
    } else {
      return out;
    }
  }
}

/** Marks the current step done now (the Next button). */
export function skip(marks: readonly Mark[], steps: readonly GuideStep[], activeSec: number, distM: number | null): Mark[] {
  const last = marks[marks.length - 1];
  if (!last || last.index >= steps.length) return [...marks];
  return [...marks, { index: last.index + 1, sec: activeSec, m: distM ?? last.m }];
}

export type Position = {
  /** The current step, or steps.length when the plan is complete. */
  index: number;
  complete: boolean;
  /** How far through the current step, 0–1 (0 for an open step). */
  fraction: number;
  /** What's left of the current step. */
  left: { kind: "time"; seconds: number } | { kind: "distance"; meters: number } | { kind: "open" } | { kind: "tap" };
};

export function position(steps: readonly GuideStep[], marks: readonly Mark[], activeSec: number, distM: number | null): Position {
  const last = marks[marks.length - 1] ?? { index: 0, sec: 0, m: 0 };
  if (last.index >= steps.length) return { index: steps.length, complete: true, fraction: 1, left: { kind: "open" } };
  const t = targetOf(steps[last.index]);
  if (t.kind === "time") {
    const done = Math.max(0, activeSec - last.sec);
    return { index: last.index, complete: false, fraction: Math.min(1, done / t.seconds), left: { kind: "time", seconds: Math.max(0, t.seconds - done) } };
  }
  if (t.kind === "distance") {
    if (distM === null) return { index: last.index, complete: false, fraction: 0, left: { kind: "tap" } };
    const done = Math.max(0, distM - last.m);
    return { index: last.index, complete: false, fraction: Math.min(1, done / t.meters), left: { kind: "distance", meters: Math.max(0, t.meters - done) } };
  }
  return { index: last.index, complete: false, fraction: 0, left: { kind: "open" } };
}

// Editing --------------------------------------------------------------------------------------------

/** Editing a step one by one turns a template plan into a custom one (its settings no longer apply). */
const custom = (plan: GuidePlan, steps: GuideStep[]): GuidePlan => ({ ...plan, templateId: null, values: null, steps });

export function updateStep(plan: GuidePlan, id: string, patch: Partial<Omit<GuideStep, "id">>): GuidePlan {
  return custom(plan, plan.steps.map((s) => (s.id === id ? { ...s, ...patch } : s)));
}

/** Steps already reached can't be removed or moved (that would rewrite what happened). */
export function removeStep(plan: GuidePlan, id: string, reached = 0): GuidePlan {
  const at = plan.steps.findIndex((s) => s.id === id);
  if (at < reached) return plan;
  return custom(plan, plan.steps.filter((s) => s.id !== id));
}

export function moveStep(plan: GuidePlan, id: string, by: -1 | 1, reached = 0): GuidePlan {
  const from = plan.steps.findIndex((s) => s.id === id);
  const to = from + by;
  if (from < reached || to < reached || to >= plan.steps.length) return plan;
  const steps = [...plan.steps];
  [steps[from], steps[to]] = [steps[to], steps[from]];
  return custom(plan, steps);
}

export function addStep(plan: GuidePlan, step: Omit<GuideStep, "id">, newId: NewId): GuidePlan {
  return custom(plan, [...plan.steps, { ...step, id: newId() }]);
}

/** Totals for the summary line: timed minutes and planned distance (never a guessed pace). */
export function totals(steps: readonly GuideStep[]): { seconds: number; meters: number; open: number } {
  return steps.reduce(
    (t, s) =>
      s.target.kind === "time"
        ? { ...t, seconds: t.seconds + s.target.seconds }
        : s.target.kind === "distance"
          ? { ...t, meters: t.meters + s.target.meters }
          : { ...t, open: t.open + 1 },
    { seconds: 0, meters: 0, open: 0 },
  );
}
