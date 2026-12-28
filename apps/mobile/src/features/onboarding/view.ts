import { seasonNameOn, seasonWeeksLeft, workoutGap, type Answers, type OnboardingFlow, type OnboardingStep } from "@squad-six/shared";

// Pure helpers for the onboarding screens (kept free of React Native so they can be unit-tested).

export type SavedProgress = { flowVersion: number; stepId: string; answers: Answers };

/** Progress saved on the phone, or null when it is missing, unreadable, or from another flow version. */
export function parseSavedProgress(raw: string | null, flowVersion: number): SavedProgress | null {
  if (!raw) return null;
  try {
    const v = JSON.parse(raw) as Partial<SavedProgress>;
    if (v.flowVersion !== flowVersion || typeof v.stepId !== "string") return null;
    if (!v.answers || typeof v.answers !== "object" || Array.isArray(v.answers)) return null;
    return { flowVersion, stepId: v.stepId, answers: v.answers };
  } catch {
    return null;
  }
}

/**
 * Replaces {name}-style placeholders. Unknown placeholders are left out rather than shown raw. The copy is written for
 * more than one ("{goal} workouts"), so a single one loses its s.
 */
export function fill(template: string, values: Record<string, string | number | null | undefined>): string {
  return template
    .replace(/\{([a-z_]+)\}/g, (_, key: string) => {
      const v = values[key];
      return v === null || v === undefined ? "" : String(v);
    })
    .replace(/(?<!\d)1 (workout|week|day)s\b/g, "1 $1")
    .replace(/ {2,}/g, " ")
    .replace(/ ([,.!?])/g, "$1")
    .trim();
}

type InfoStep = Extract<OnboardingStep, { type: "info" }>;

/**
 * How far along the season's landscape a step stands: 0 in the dark foothills, 1 at the sun. The welcome shows the
 * sun, the first question starts at the edge, and the finished plan is the arrival.
 */
export function walkedTo(flow: OnboardingFlow, path: readonly string[], stepId: string): number {
  const layoutOf = (id: string) => {
    const step = flow.steps.find((s) => s.id === id);
    return step?.type === "info" ? step.layout : null;
  };
  if (layoutOf(stepId) === "welcome") return 1;
  const start = path.length && layoutOf(path[0]) === "welcome" ? 1 : 0;
  const plan = path.findIndex((id) => layoutOf(id) === "plan");
  const end = plan > start ? plan : path.length - 1;
  return Math.min(1, Math.max(0, (path.indexOf(stepId) - start) / Math.max(1, end - start)));
}

/**
 * The gap screen's title, big number and text, from the person's own answers. `week` is one week of the goal: how
 * many workouts it has and how many of them they do already.
 */
export function gapView(step: InfoStep, answers: Answers) {
  const gap = workoutGap(answers, step.params);
  const week = gap ? { goal: gap.goal, done: Math.min(gap.current, gap.goal) } : null;
  if (!gap || gap.yearly === 0) {
    return {
      title: step.copy.none_title ?? step.title,
      number: null,
      unit: null,
      body: step.copy.none_body ?? "",
      week,
    };
  }
  return {
    title: step.title,
    number: gap.yearly,
    unit: step.copy.unit ?? "",
    body: fill(step.body ?? "", { current: gap.current, goal: gap.goal }),
    week,
  };
}

/** A text as separate sentences, so a screen that says a few things says them one at a time. */
export function sentences(text: string | undefined): string[] {
  return text ? text.split(/(?<=[.!?])\s+(?=\p{Lu})/u) : [];
}

/**
 * The marks for one season of the year picture as two SVG paths: a line per week, a mark per workout of the goal.
 * The first `done` marks of every line are the workouts already in the person's week.
 */
export function weekMarks({ goal, done, weeks, width, height }: { goal: number; done: number; weeks: number; width: number; height: number }) {
  const GAP = 3;
  const w = (width - GAP * (goal - 1)) / goal;
  const h = (height - GAP * (weeks - 1)) / weeks;
  const n = (v: number) => Math.round(v * 100) / 100;
  const from = (first: number, last: number) => {
    let d = "";
    for (let week = 0; week < weeks; week++) {
      for (let i = first; i < last; i++) d += `M${n(i * (w + GAP))} ${n(week * (h + GAP))}h${n(w)}v${n(h)}h${n(-w)}z`;
    }
    return d;
  };
  return { done: from(0, done), missing: from(done, goal) };
}

type NumberStep = Extract<OnboardingStep, { type: "number" }>;

/** The days to draw for a "days a week" question (a number up to 7 with every value on offer), or null for any other number. */
export function daysOfWeek(step: NumberStep): number[] | null {
  const days = Array.from({ length: step.max }, (_, i) => i + 1);
  return step.max === 7 && step.min >= 0 && step.min <= 1 && days.every((d) => step.presets.includes(d)) ? days : null;
}

/**
 * Whether a step shows its Continue button. One tap answers a single choice, a day count or a city, and the screen
 * moves on by itself, so those have a button only when coming back to them, when they may be left open, and when
 * nothing comes after them (the button is then the only way to finish).
 */
export function hasButton(step: OnboardingStep, { answered, last }: { answered: boolean; last: boolean }): boolean {
  if (step.type === "single_choice" || step.type === "city" || (step.type === "number" && daysOfWeek(step))) {
    return !step.required || answered || last;
  }
  return true;
}

/** `kind` picks the small picture beside the words. */
export type PlanRow = { kind: "goal" | "squad" | "city" | "season"; label: string; value: string };

/** The plan screen: one row per thing the person chose. `cityName` is looked up by the screen. */
export function planView(step: InfoStep, answers: Answers, cityName: string | null, today: Date) {
  const p = step.params;
  const name = typeof answers[p.name] === "string" ? String(answers[p.name]).trim() : "";
  const goal = answers[p.goal];
  const squad = answers[p.squad];
  const rows: PlanRow[] = [];
  if (typeof goal === "number") rows.push({ kind: "goal", label: "Weekly goal", value: fill(step.copy.goal ?? "{goal} a week", { goal }) });
  if (typeof squad === "string" && step.copy[`squad_${squad}`]) rows.push({ kind: "squad", label: "Squad", value: step.copy[`squad_${squad}`] });
  if (cityName) rows.push({ kind: "city", label: "Competing in", value: cityName });
  if (step.copy.season) {
    rows.push({ kind: "season", label: "Season", value: fill(step.copy.season, { weeks: seasonWeeksLeft(today), year: seasonNameOn(today) }) });
  }
  return { title: fill(step.title, { name }).replace(/,$/, ""), rows };
}

/** Where to go once onboarding is finished, from the "who are you training with" answer. */
export function routeAfterOnboarding(answers: Answers): "/join" | "/create-squad" | null {
  if (answers.squad === "code") return "/join";
  if (answers.squad === "start") return "/create-squad";
  return null;
}
