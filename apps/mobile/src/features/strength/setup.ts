import {
  STRENGTH_LIMITATIONS,
  STRENGTH_MINUTES,
  STRENGTH_PLAN_DAYS,
  STRENGTH_PRIORITIES,
  strengthProgressSchema,
  strengthSetupSchema,
  type StrengthPrefsPayload,
} from "@squad-six/shared";
import { ACCESS, type Access, type BodyweightEquipment, type Method } from "./library";
import { LIMITATION_LABEL, PRIORITY_LABEL, splitOptions, type Priority, type Split } from "./program";
import { suggestedWeekdays } from "./schedule";
import type { Goal, Level, Limitation } from "./templates";

// The training program setup ("start your journey"): asked the first time someone opens the Workout
// section, and again from "Change setup". The answers build the program (program.ts); afterwards the
// section opens straight on today. Pure, so it is unit-tested; the screens only render it. Saved with the
// other strength preferences (see prefs.ts).

/** The saved setup: goal, days (and which ones), minutes, split, priorities and limitations. */
export type Setup = NonNullable<StrengthPrefsPayload["setup"]>;

/** The plan session someone last started, and when, so the next visit knows which one is next. */
export type PlanProgress = { index: number; at: number };

export const MIN_DAYS = STRENGTH_PLAN_DAYS.min;
export const MAX_DAYS = STRENGTH_PLAN_DAYS.max;
export const MINUTE_OPTIONS = STRENGTH_MINUTES;
export type Minutes = (typeof STRENGTH_MINUTES)[number];
/** Sessions without a saved length (set up before it was asked) are planned for an hour. */
export const DEFAULT_MINUTES: Minutes = 60;

export const GOALS: readonly { value: Goal; label: string; detail: string }[] = [
  { value: "muscle", label: "Build muscle", detail: "Moderate weights, 6–15 reps, plenty of sets" },
  { value: "strength", label: "Get stronger", detail: "Heavy big lifts, fewer reps, longer rest" },
  { value: "fat_loss", label: "Lose fat", detail: "Keep your muscle while you lose fat: brisk sessions, shorter rest" },
  { value: "athletic", label: "Athletic performance", detail: "Strength and power for sport, plus single-leg work" },
  { value: "general", label: "General fitness", detail: "A bit of everything, sustainable" },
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

export const LEVEL_CHOICES: readonly { value: Level; label: string; detail: string }[] = [
  { value: "beginner", label: "Beginner", detail: "New to it, or less than 6 months of steady training" },
  { value: "intermediate", label: "Intermediate", detail: "6 months to 2 years, comfortable with the main lifts" },
  { value: "advanced", label: "Advanced", detail: "2+ years of consistent, structured training" },
];

export const levelLabel = (l: Level) => LEVEL_CHOICES.find((x) => x.value === l)?.label ?? "";

export const PRIORITY_CHOICES = STRENGTH_PRIORITIES.map((value) => ({ value, label: PRIORITY_LABEL[value] }));
export const LIMITATION_CHOICES = STRENGTH_LIMITATIONS.map((value) => ({ value, label: LIMITATION_LABEL[value] }));
export const MAX_PRIORITIES = 2;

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

export type StepId = "method" | "access" | "equipment" | "level" | "goal" | "days" | "minutes" | "split" | "priorities" | "limitations" | "review" | "focus";
export type Answers = {
  method?: Method;
  access?: Access;
  /** Bodyweight only; an empty list is an answer ("No equipment"). */
  equipment?: BodyweightEquipment[];
  level?: Level;
  goal?: Goal;
  /** The weekdays to train (0 = Sunday); how many is the number of days. */
  weekdays?: number[];
  minutes?: Minutes;
  split?: Split;
  /** Up to two areas to emphasise; an empty list is an answer ("No preference"). */
  priorities?: Priority[];
  /** Joints to go easy on; an empty list is an answer ("None"). */
  limitations?: Limitation[];
  /** "Train something else": a focus for today only, or null to pick exercises. */
  focus?: string | null;
};

const dayCount = (a: Answers) => a.weekdays?.length ?? 0;
/** The split question only appears when the number of days offers a choice. */
const asksSplit = (a: Answers) => dayCount(a) < MIN_DAYS || splitOptions(dayCount(a)).length > 1;

/** The questions to ask, in order, for these answers so far. `todayOnly` asks just what to train today. */
export function stepPath(a: Answers, todayOnly = false): StepId[] {
  if (todayOnly) return ["focus"];
  return [
    "method",
    a.method === "bodyweight" ? "equipment" : "access",
    "level",
    "goal",
    "days",
    "minutes",
    ...(asksSplit(a) ? (["split"] as const) : []),
    "priorities",
    "limitations",
    "review",
  ];
}

/**
 * Questions answered with one tap of a short list move on by themselves, after a beat so the choice is
 * seen landing. The rest wait for Continue: multi-select questions, choices with a real consequence that
 * people compare (the goal, the split, today's focus) and the review.
 */
export const AUTO_ADVANCE: ReadonlySet<StepId> = new Set(["method", "access", "level", "minutes"]);

/** How long a one-tap answer stays on screen before the next question slides in (ms). */
export const ADVANCE_DELAY_MS = 420;

/** The total the progress bar counts towards (the split question counts until the days rule it out). */
export function progressTotal(a: Answers, todayOnly = false): number {
  return stepPath(a, todayOnly).length;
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
    case "goal":
      return a.goal !== undefined;
    case "days":
      return dayCount(a) >= MIN_DAYS && dayCount(a) <= MAX_DAYS;
    case "minutes":
      return a.minutes !== undefined;
    case "split":
      return a.split !== undefined;
    case "priorities":
      return a.priorities !== undefined && a.priorities.length <= MAX_PRIORITIES;
    case "limitations":
      return a.limitations !== undefined;
    case "review":
      return setupFrom(a) !== null;
    case "focus":
      return a.focus !== undefined;
  }
}

/** The setup the answers describe, or null while something is missing. */
export function setupFrom(a: Answers): Setup | null {
  if (!a.goal || !isAnswered("days", a) || !a.minutes || !a.priorities || !a.limitations) return null;
  const weekdays = [...new Set(a.weekdays)].sort((x, y) => x - y);
  const split = a.split && splitOptions(weekdays.length).some((o) => o.split === a.split) ? a.split : "auto";
  return { mode: "plan", goal: a.goal, days: weekdays.length, weekdays, minutes: a.minutes, split, priorities: a.priorities, limitations: a.limitations };
}

/** Answers to start from: the current setup and preferences, so "Change setup" shows what was chosen. */
export function answersFrom(p: {
  access: Access;
  level: Level | null;
  setup: Setup | null;
  method: Method;
  equipment: BodyweightEquipment[];
}): Answers {
  const a: Answers = {};
  if (p.setup) {
    a.method = p.method;
    if (p.method === "bodyweight") a.equipment = p.equipment;
    else if (p.access !== "bodyweight") a.access = p.access;
    Object.assign(a, {
      goal: p.setup.goal,
      weekdays: p.setup.weekdays?.length === p.setup.days ? [...p.setup.weekdays] : suggestedWeekdays(p.setup.days),
      minutes: p.setup.minutes,
      split: p.setup.split,
      priorities: p.setup.priorities ? [...p.setup.priorities] : undefined,
      limitations: p.setup.limitations ? [...p.setup.limitations] : undefined,
    });
  }
  if (p.level) a.level = p.level;
  return a;
}

const ACCESS_VALUES = new Set<string>(ACCESS.map((x) => x.value));

/** A setup read back (from the phone or the account), or null if it is missing or can't be read (asked again). */
export function parseSetup(raw: unknown): Setup | null {
  const r = strengthSetupSchema.safeParse(raw);
  return r.success ? r.data : null;
}

export function parseProgress(raw: unknown): PlanProgress | null {
  const r = strengthProgressSchema.safeParse(raw);
  return r.success ? r.data : null;
}

/** The goal suggestions are built for: the program's goal, or the standard ranges without one. */
export const goalOf = (setup: Setup | null): Goal | undefined => setup?.goal;

export const isAccess = (v: unknown): v is Access => typeof v === "string" && ACCESS_VALUES.has(v);
