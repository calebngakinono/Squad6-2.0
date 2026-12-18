import { STRENGTH_PLAN_DAYS, strengthProgressSchema, strengthSetupSchema } from "@squad-six/shared";
import { ACCESS, type Access, type BodyweightEquipment, type Method } from "./library";
import { focusById, type Focus, type Goal, type Level } from "./templates";

// The strength setup: a few questions asked the first time someone opens Strength (and again when they
// choose "Change setup"). The answers decide what Strength suggests from then on: either a weekly plan
// that rotates through sessions, or the focus they usually train. Pure, so it is unit-tested; the
// screens only render it. Saved with the other strength preferences (see prefs.ts).

/** A weekly plan (goal and days) or no plan (the focus they picked last, or null for "my own exercises"). */
export type Setup = { mode: "plan"; goal: Goal; days: number } | { mode: "free"; focus: string | null };

/** The plan session someone last started, and when, so the next visit knows which one is next. */
export type PlanProgress = { index: number; at: number };

export const MIN_DAYS = STRENGTH_PLAN_DAYS.min;
export const MAX_DAYS = STRENGTH_PLAN_DAYS.max;
export const DAY_OPTIONS = Array.from({ length: MAX_DAYS - MIN_DAYS + 1 }, (_, i) => MIN_DAYS + i);

export const GOALS: readonly { value: Goal; label: string; detail: string }[] = [
  { value: "muscle", label: "Build muscle", detail: "Moderate weight, 6–15 reps" },
  { value: "strength", label: "Get stronger", detail: "Heavy big lifts, fewer reps" },
  { value: "general", label: "Stay fit", detail: "A bit of everything" },
  { value: "endurance", label: "Tone and endurance", detail: "Lighter weight, more reps" },
];

export const goalLabel = (g: Goal) => GOALS.find((x) => x.value === g)?.label ?? "";

export const METHOD_CHOICES: readonly { value: Method; label: string; detail: string }[] = [
  { value: "gym", label: "Full gym", detail: "Machines, barbells, dumbbells and cables" },
  { value: "bodyweight", label: "Bodyweight", detail: "Calisthenics, with whatever equipment you have" },
];

/** A gym athlete's equipment (the Bodyweight method asks about its own pieces instead). */
export const ACCESS_CHOICES: readonly { value: Access; label: string }[] = [
  { value: "gym", label: "A full gym" },
  { value: "dumbbells", label: "Dumbbells and a bench" },
];

export const LEVEL_CHOICES: readonly { value: Level; label: string }[] = [
  { value: "new", label: "I'm getting started" },
  { value: "experienced", label: "I've been lifting a while" },
];

// Which focus each day of the week trains. The same split works for every goal (the goal changes the
// numbers); muscle and strength get the splits usually recommended for them at three days.
const SPLITS: Record<number, readonly string[]> = {
  2: ["full", "full"],
  3: ["full", "upper", "lower"],
  4: ["upper", "lower", "upper", "lower"],
  5: ["push", "pull", "legs", "upper", "lower"],
  6: ["push", "pull", "legs", "push", "pull", "legs"],
};

const clampDays = (days: number) => Math.min(MAX_DAYS, Math.max(MIN_DAYS, Math.round(days)));

/** The sessions of a weekly plan, in order. Built only from the existing focuses. */
export function planSessions(goal: Goal, days: number): Focus[] {
  const d = clampDays(days);
  let ids = SPLITS[d];
  if (goal === "muscle" && d === 3) ids = ["push", "pull", "legs"];
  if (goal === "strength" && d === 3) ids = ["lower", "upper", "full"];
  if (goal === "strength" && d >= 5) ids = Array.from({ length: d }, (_, i) => (i % 2 === 0 ? "lower" : "upper"));
  return ids.map((id) => focusById(id)!);
}

/**
 * Which plan session is next. `progress` is where the plan stood at a moment: the session started then,
 * or the first one when the plan was set up. Every gym workout finished since moves it on by one, however
 * it was recorded (live with sets, live without ticking sets, or from Apple Health, e.g. another app), so
 * training elsewhere doesn't leave the plan stuck on day 1. A session started and then discarded, with
 * nothing finished, stays next.
 */
export function nextSessionIndex(count: number, progress: PlanProgress | null, finishes: readonly number[]): number {
  if (count <= 0 || !progress) return 0;
  const done = finishes.filter((at) => at >= progress.at).length;
  return (((progress.index + done) % count) + count) % count;
}

/** A gym workout this short without a logged set was a mis-tap or a test, not a session of the plan. */
export const PLAN_SESSION_MIN_SECONDS = 10 * 60;

/**
 * When each finished gym workout ended (ms), newest first: every one with a logged set, and the others
 * (no sets ticked, or from Apple Health) once they ran 10 minutes or more.
 */
export function planFinishes(
  sessions: readonly { id: string; ended_at: string | null; active_seconds: number | null }[],
  withSets: ReadonlySet<string>,
): number[] {
  return sessions
    .filter((s) => s.ended_at !== null && (withSets.has(s.id) || (s.active_seconds ?? 0) >= PLAN_SESSION_MIN_SECONDS))
    .map((s) => Date.parse(s.ended_at!))
    .filter(Number.isFinite)
    .sort((a, b) => b - a);
}

// The questionnaire ------------------------------------------------------------------------------------

export type StepId = "method" | "access" | "equipment" | "level" | "plan" | "goal" | "days" | "review" | "focus";
export type Answers = {
  method?: Method;
  access?: Access;
  /** Bodyweight only; an empty list is an answer ("No equipment"). */
  equipment?: BodyweightEquipment[];
  level?: Level;
  wantsPlan?: boolean;
  goal?: Goal;
  days?: number;
  focus?: string | null;
};

/** The questions to ask, in order, for these answers so far. `todayOnly` asks just what to train today. */
export function stepPath(a: Answers, todayOnly = false): StepId[] {
  if (todayOnly) return ["focus"];
  const start: StepId[] = ["method", a.method === "bodyweight" ? "equipment" : "access", "level", "plan"];
  if (a.wantsPlan === true) return [...start, "goal", "days", "review"];
  if (a.wantsPlan === false) return [...start, "focus"];
  return start;
}

/**
 * Questions answered with one tap of a short either/or list move on by themselves, after a beat so the
 * choice is seen landing. The rest wait for Continue: choices with a real consequence that people
 * compare (the goal, how many days, today's focus) and the plan review.
 */
export const AUTO_ADVANCE: ReadonlySet<StepId> = new Set(["method", "access", "level", "plan"]);

/** How long a one-tap answer stays on screen before the next question slides in (ms). */
export const ADVANCE_DELAY_MS = 420;

/**
 * The total the progress bar counts towards. Until "Want a weekly plan?" is answered it counts the
 * longer (plan) route, so the bar never runs backwards; "No" then shortens it to its real length.
 */
export function progressTotal(a: Answers, todayOnly = false): number {
  if (todayOnly) return 1;
  return stepPath(a.wantsPlan === undefined ? { ...a, wantsPlan: true } : a).length;
}

export function isAnswered(step: StepId, a: Answers): boolean {
  switch (step) {
    case "method":
      return a.method !== undefined;
    case "access":
      return a.access !== undefined;
    case "equipment":
      return a.equipment !== undefined;
    case "level":
      return a.level !== undefined;
    case "plan":
      return a.wantsPlan !== undefined;
    case "goal":
      return a.goal !== undefined;
    case "days":
      return a.days !== undefined;
    case "review":
      return a.goal !== undefined && a.days !== undefined;
    case "focus":
      return a.focus !== undefined;
  }
}

/** The setup the answers describe, or null while something is missing. */
export function setupFrom(a: Answers): Setup | null {
  if (a.wantsPlan === true) return a.goal && a.days !== undefined ? { mode: "plan", goal: a.goal, days: clampDays(a.days) } : null;
  if (a.wantsPlan === false) return a.focus !== undefined ? { mode: "free", focus: a.focus } : null;
  return null;
}

/** Answers to start from: the current setup and preferences, so "Change setup" shows what was chosen. */
export function answersFrom(p: { access: Access; level: Level | null; setup: Setup | null; method: Method; equipment: BodyweightEquipment[] }): Answers {
  const a: Answers = {};
  if (p.setup) {
    a.method = p.method;
    if (p.method === "bodyweight") a.equipment = p.equipment;
    else if (p.access !== "bodyweight") a.access = p.access;
  }
  if (p.level) a.level = p.level;
  if (p.setup?.mode === "plan") Object.assign(a, { wantsPlan: true, goal: p.setup.goal, days: p.setup.days });
  if (p.setup?.mode === "free") a.wantsPlan = false;
  return a;
}

const ACCESS_VALUES = new Set<string>(ACCESS.map((x) => x.value));

/**
 * A setup read back (from the phone or the account), or null if it is missing, malformed, or names a
 * focus this version doesn't have.
 */
export function parseSetup(raw: unknown): Setup | null {
  const r = strengthSetupSchema.safeParse(raw);
  if (!r.success) return null;
  if (r.data.mode === "free" && r.data.focus !== null && !focusById(r.data.focus)) return null;
  return r.data;
}

export function parseProgress(raw: unknown): PlanProgress | null {
  const r = strengthProgressSchema.safeParse(raw);
  return r.success ? r.data : null;
}

/** The goal suggestions are built for: the plan's goal, or the standard ranges without a plan. */
export const goalOf = (setup: Setup | null): Goal | undefined => (setup?.mode === "plan" ? setup.goal : undefined);

export const isAccess = (v: unknown): v is Access => typeof v === "string" && ACCESS_VALUES.has(v);
