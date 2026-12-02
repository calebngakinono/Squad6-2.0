import { ACCESS, type Access } from "./library";
import { focusById, type Focus, type Goal, type Level } from "./templates";

// The strength setup: a few questions asked the first time someone opens Strength (and again when they
// choose "Change setup"). The answers decide what Strength suggests from then on: either a weekly plan
// that rotates through sessions, or the focus they usually train. Pure, so it is unit-tested; the
// screens only render it. Kept on the phone with the other strength preferences.

/** A weekly plan (goal and days) or no plan (the focus they picked last, or null for "my own exercises"). */
export type Setup = { mode: "plan"; goal: Goal; days: number } | { mode: "free"; focus: string | null };

/** The plan session someone last started, and when, so the next visit knows which one is next. */
export type PlanProgress = { index: number; at: number };

export const MIN_DAYS = 2;
export const MAX_DAYS = 6;
export const DAY_OPTIONS = Array.from({ length: MAX_DAYS - MIN_DAYS + 1 }, (_, i) => MIN_DAYS + i);

export const GOALS: readonly { value: Goal; label: string; detail: string }[] = [
  { value: "muscle", label: "Build muscle", detail: "Moderate weight, 6–15 reps" },
  { value: "strength", label: "Get stronger", detail: "Heavy big lifts, fewer reps" },
  { value: "general", label: "Stay fit", detail: "A bit of everything" },
  { value: "endurance", label: "Tone and endurance", detail: "Lighter weight, more reps" },
];

export const goalLabel = (g: Goal) => GOALS.find((x) => x.value === g)?.label ?? "";

export const ACCESS_CHOICES: readonly { value: Access; label: string }[] = [
  { value: "gym", label: "A full gym" },
  { value: "dumbbells", label: "Dumbbells" },
  { value: "bodyweight", label: "No equipment" },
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
 * Which plan session is next. After someone starts a session, the next one comes up once a strength
 * workout has been logged since (`lastWorkoutAt`, from their history). A session started and then
 * discarded, with nothing logged, stays next.
 */
export function nextSessionIndex(count: number, progress: PlanProgress | null, lastWorkoutAt: number | null): number {
  if (count <= 0 || !progress) return 0;
  const done = lastWorkoutAt != null && lastWorkoutAt >= progress.at;
  return (((progress.index + (done ? 1 : 0)) % count) + count) % count;
}

// The questionnaire ------------------------------------------------------------------------------------

export type StepId = "access" | "level" | "plan" | "goal" | "days" | "review" | "focus";
export type Answers = { access?: Access; level?: Level; wantsPlan?: boolean; goal?: Goal; days?: number; focus?: string | null };

/** The questions to ask, in order, for these answers so far. `todayOnly` asks just what to train today. */
export function stepPath(a: Answers, todayOnly = false): StepId[] {
  if (todayOnly) return ["focus"];
  const start: StepId[] = ["access", "level", "plan"];
  if (a.wantsPlan === true) return [...start, "goal", "days", "review"];
  if (a.wantsPlan === false) return [...start, "focus"];
  return start;
}

export function isAnswered(step: StepId, a: Answers): boolean {
  switch (step) {
    case "access":
      return a.access !== undefined;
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
export function answersFrom(p: { access: Access; level: Level | null; setup: Setup | null }): Answers {
  const a: Answers = {};
  if (p.setup) a.access = p.access;
  if (p.level) a.level = p.level;
  if (p.setup?.mode === "plan") Object.assign(a, { wantsPlan: true, goal: p.setup.goal, days: p.setup.days });
  if (p.setup?.mode === "free") a.wantsPlan = false;
  return a;
}

const GOAL_VALUES = new Set<string>(GOALS.map((g) => g.value));
const ACCESS_VALUES = new Set<string>(ACCESS.map((x) => x.value));

/** A setup read back from the phone, or null if it is missing or from a shape this version doesn't know. */
export function parseSetup(raw: unknown): Setup | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  if (r.mode === "plan" && typeof r.goal === "string" && GOAL_VALUES.has(r.goal) && typeof r.days === "number" && Number.isFinite(r.days)) {
    return { mode: "plan", goal: r.goal as Goal, days: clampDays(r.days) };
  }
  if (r.mode === "free" && (r.focus === null || (typeof r.focus === "string" && focusById(r.focus)))) {
    return { mode: "free", focus: r.focus as string | null };
  }
  return null;
}

export function parseProgress(raw: unknown): PlanProgress | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  return Number.isInteger(r.index) && (r.index as number) >= 0 && typeof r.at === "number" ? { index: r.index as number, at: r.at } : null;
}

/** The goal suggestions are built for: the plan's goal, or the standard ranges without a plan. */
export const goalOf = (setup: Setup | null): Goal | undefined => (setup?.mode === "plan" ? setup.goal : undefined);

export const isAccess =(v: unknown): v is Access => typeof v === "string" && ACCESS_VALUES.has(v);
