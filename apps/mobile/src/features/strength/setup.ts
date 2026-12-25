import {
  STRENGTH_LIMITATIONS,
  STRENGTH_MINUTES,
  STRENGTH_PLAN_DAYS,
  STRENGTH_PRIORITIES,
  strengthProgressSchema,
  strengthSetupSchema,
  type StrengthPrefsPayload,
} from "@squad-six/shared";
import { ACCESS, EQUIPMENT_LABEL, type Access, type BodyweightEquipment, type Method } from "./library";
import { LIMITATION_LABEL, PRIORITY_LABEL, resolveSplit, splitOptions, type Priority, type Split } from "./program";
import { suggestedWeekdays, WEEKDAY_LABEL, WEEKDAY_SHORT } from "./schedule";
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

/** What someone trains with. The gym programs come in two sizes; Bodyweight asks about its own equipment next. */
export const METHOD_CHOICES: readonly { method: Method; access?: Access; label: string; short: string; detail: string }[] = [
  { method: "gym", access: "gym", label: "Full gym", short: "Full gym", detail: "Machines, barbells, dumbbells and cables" },
  { method: "gym", access: "dumbbells", label: "Dumbbells and a bench", short: "Dumbbells", detail: "At home, or in a small gym" },
  { method: "bodyweight", label: "Bodyweight", short: "Bodyweight", detail: "Calisthenics, with or without equipment" },
];

export const chosenMethod = (a: Answers) => METHOD_CHOICES.find((o) => o.method === a.method && (o.method === "bodyweight" || o.access === a.access));

/** What each piece of equipment adds to a bodyweight program. */
export const EQUIPMENT_ADDS: Record<BodyweightEquipment, string> = {
  pullup_bar: "Pull-ups, chin-ups and hanging leg raises",
  dip_bars: "Dips, from lowering yourself to full reps",
  bands: "Band pull-aparts, and help with pull-ups",
  rings: "Ring rows, push-ups and dips",
  parallettes: "Tuck L-sits and L-sits",
  vest: "Weighted pull-ups and dips on your bars",
};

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

export type StepId = "method" | "equipment" | "level" | "goal" | "week" | "priorities" | "limitations" | "review" | "focus";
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
  /** Chosen on the review, next to the week it makes. Unset is the recommended one. */
  split?: Split;
  /** Up to two areas to emphasise; an empty list is an answer ("No preference"). */
  priorities?: Priority[];
  /** Joints to go easy on; an empty list is an answer ("Nothing"). */
  limitations?: Limitation[];
  /** "Train something else": a focus for today only, or null to pick exercises. */
  focus?: string | null;
};

const dayCount = (a: Answers) => a.weekdays?.length ?? 0;

/** The questions to ask, in order, for these answers so far. `todayOnly` asks just what to train today. */
export function stepPath(a: Answers, todayOnly = false): StepId[] {
  if (todayOnly) return ["focus"];
  return ["method", ...(a.method === "bodyweight" ? (["equipment"] as const) : []), "level", "goal", "week", "priorities", "limitations", "review"];
}

/**
 * Where Continue goes: the next question. While one answer is being changed from the review it goes back there, by way of
 * anything the change left open (switching to Bodyweight asks for the equipment). Null after the last one.
 */
export function stepAfter(id: StepId, a: Answers, { changing = false, todayOnly = false } = {}): StepId | null {
  const path = stepPath(a, todayOnly);
  if (changing) return path.find((s) => s !== id && !isAnswered(s, a)) ?? "review";
  return path[path.indexOf(id) + 1] ?? null;
}

/**
 * Questions with one answer: a tap moves on, after a beat so the choice is seen landing. Questions that take several
 * answers wait for the button.
 */
export const ONE_TAP: ReadonlySet<StepId> = new Set(["method", "level", "goal"]);

/** How long a one-tap answer stays on screen before the next question comes in (ms). */
export const ADVANCE_DELAY_MS = 420;

/** The button under a question, or null when a tap on the answer is enough. An answer given before needs a way past it. */
export function buttonFor(step: StepId, a: Answers, { answeredBefore, saved }: { answeredBefore: boolean; saved: boolean }): string | null {
  if (ONE_TAP.has(step) && !answeredBefore) return null;
  // Leaving these empty is an answer too, so the button says it.
  if (step === "equipment" && !a.equipment?.length) return "No equipment";
  if (step === "priorities" && !a.priorities?.length) return "No preference";
  if (step === "limitations" && !a.limitations?.length) return "Nothing to go easy on";
  if (step === "review") return saved ? "Save my program" : "Start my program";
  // Two questions share this step, and the second can be below the fold: the button says which one is still open.
  if (step === "week" && !isAnswered(step, a)) return dayCount(a) >= MIN_DAYS && dayCount(a) <= MAX_DAYS ? "Pick the minutes" : "Pick your days";
  return "Continue";
}

/** The answers with an empty choice filled in, for leaving a question that may be left empty. */
export function settled(step: StepId, a: Answers): Answers {
  if (step === "equipment" || step === "priorities" || step === "limitations") return { ...a, [step]: a[step] ?? [] };
  return a;
}

export function isAnswered(step: StepId, a: Answers): boolean {
  switch (step) {
    case "method":
      return chosenMethod(a) !== undefined;
    case "equipment":
      return a.equipment !== undefined;
    case "level":
      return a.level !== undefined;
    case "goal":
      return a.goal !== undefined;
    case "week":
      return dayCount(a) >= MIN_DAYS && dayCount(a) <= MAX_DAYS && a.minutes !== undefined;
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

/** What the days chosen so far mean, said under the question. */
export function weekLine(a: Answers): string {
  const n = dayCount(a);
  if (n < MIN_DAYS) return `Pick ${MIN_DAYS} to ${MAX_DAYS} days.`;
  if (n > MAX_DAYS) return `${MAX_DAYS} at most: everyone needs a rest day.`;
  return `${n} days a week${a.minutes ? `, ${a.minutes} minutes each` : ""}.`;
}

const listed = (words: readonly string[], none: string) => (words.length ? words.join(", ") : none);

/** Every answer in a few words, in the order asked, for the review to show and change. */
export function answerRows(a: Answers): { step: StepId; label: string; value: string }[] {
  const days = [...(a.weekdays ?? [])].sort(mondayFirst);
  const value: Partial<Record<StepId, string>> = {
    method: chosenMethod(a)?.label,
    equipment: listed((a.equipment ?? []).map((q) => EQUIPMENT_LABEL[q]), "None"),
    level: a.level && levelLabel(a.level),
    goal: a.goal && goalLabel(a.goal),
    week: `${listed(days.map((d) => WEEKDAY_SHORT[d]), "No days yet")}${a.minutes ? ` · ${a.minutes} min` : ""}`,
    priorities: listed((a.priorities ?? []).map((p) => PRIORITY_LABEL[p]), "No preference"),
    limitations: listed((a.limitations ?? []).map((l) => LIMITATION_LABEL[l]), "Nothing"),
  };
  return stepPath(a)
    .filter((step) => step !== "review")
    .map((step) => ({ step, label: ROW_LABEL[step as keyof typeof ROW_LABEL], value: value[step] ?? "" }));
}

const ROW_LABEL = { method: "Train with", equipment: "Equipment", level: "Experience", goal: "Goal", week: "Week", priorities: "Focus on", limitations: "Go easy on" } as const;

/** The week as people read it, Monday first (Sunday is 0 in dates). */
export const mondayFirst = (a: number, b: number) => ((a + 6) % 7) - ((b + 6) % 7);
export const WEEK = [1, 2, 3, 4, 5, 6, 0].map((day) => ({ day, label: WEEKDAY_LABEL[day], short: WEEKDAY_SHORT[day] }));

/** The other way to split this many days, for the review to offer, with the split in use. Null when there is only one way. */
export function otherSplit(a: Answers) {
  const options = splitOptions(dayCount(a));
  if (options.length < 2) return null;
  const now = resolveSplit(dayCount(a), a.split);
  const other = options.find((o) => o.split !== now.split)!;
  return { label: other.label, recommended: other.recommended, value: (other.recommended ? "auto" : other.split) as Split };
}

/** Whether two sets of answers make the same program, for asking before changes are left behind. */
export function sameAnswers(a: Answers, b: Answers): boolean {
  const key = (x: Answers) => JSON.stringify([setupFrom(x), x.level, x.method, x.method === "bodyweight" ? [...(x.equipment ?? [])].sort() : x.access]);
  return key(a) === key(b);
}

/** Whether a changed program still has the same sessions in the same order. Then it keeps its place in the week. */
export function sameSessions(a: { method: Method; setup: Setup }, b: { method: Method; setup: Setup }): boolean {
  const ids = (s: Setup) => resolveSplit(s.days, s.split).sessions.map((x) => x.id);
  return a.method === b.method && ids(a.setup).join() === ids(b.setup).join();
}

/** The setup the answers describe, or null while something is missing. */
export function setupFrom(a: Answers): Setup | null {
  if (!a.goal || !isAnswered("week", a) || !a.minutes || !a.priorities || !a.limitations) return null;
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
