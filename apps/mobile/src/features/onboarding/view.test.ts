import { onboardingFlowSchema, onboardingStepSchema, type OnboardingStep } from "@squad-six/shared";
import { describe, expect, it } from "vitest";
import { daysOfWeek, fill, gapView, hasButton, parseSavedProgress, planView, routeAfterOnboarding, sentences, walkedTo, weekMarks } from "./view";

type InfoStep = Extract<OnboardingStep, { type: "info" }>;
const info = (v: unknown) => onboardingStepSchema.parse(v) as InfoStep;

const gap = info({
  id: "gap",
  type: "info",
  layout: "gap",
  title: "Here's the gap",
  body: "You want {goal} workouts a week and do {current} today.",
  params: { current: "days_now", goal: "weekly_commitment" },
  copy: { unit: "workouts a year", none_title: "You're already there.", none_body: "Stay there." },
});

const plan = info({
  id: "plan",
  type: "info",
  layout: "plan",
  title: "Your plan is ready, {name}",
  params: { goal: "weekly_commitment", squad: "squad", name: "display_name", city: "city" },
  copy: { goal: "{goal} workouts a week", squad_code: "Join with your invite code", season: "{weeks} weeks left in the {year} season" },
});

describe("fill", () => {
  it("replaces placeholders and drops unknown ones cleanly", () => {
    expect(fill("Hi {name}, {goal} a week", { name: "Sam", goal: 3 })).toBe("Hi Sam, 3 a week");
    expect(fill("Ready, {name}.", {})).toBe("Ready,.");
  });

  it("says one workout and one week, and leaves every other number alone", () => {
    expect(fill("{goal} workouts a week", { goal: 1 })).toBe("1 workout a week");
    expect(fill("{weeks} weeks left", { weeks: 1 })).toBe("1 week left");
    expect(fill("{weeks} weeks left", { weeks: 11 })).toBe("11 weeks left");
  });
});

describe("gapView", () => {
  it("shows the yearly gap from the two answers", () => {
    expect(gapView(gap, { days_now: 1, weekly_commitment: 4 })).toEqual({
      title: "Here's the gap",
      number: 156,
      unit: "workouts a year",
      body: "You want 4 workouts a week and do 1 today.",
      week: { goal: 4, done: 1 },
    });
  });

  it("switches to the 'already there' copy with no number when there is no gap", () => {
    expect(gapView(gap, { days_now: 5, weekly_commitment: 4 })).toEqual({
      title: "You're already there.",
      number: null,
      unit: null,
      body: "Stay there.",
      week: { goal: 4, done: 4 },
    });
  });

  it("draws nothing without both answers", () => {
    expect(gapView(gap, { days_now: 2 }).week).toBeNull();
  });
});

describe("weekMarks", () => {
  const count = (d: string) => d.split("M").length - 1;

  it("draws one mark per workout, the ones done first", () => {
    const m = weekMarks({ goal: 4, done: 1, weeks: 13, width: 80, height: 168 });
    expect(count(m.done)).toBe(13);
    // Three missing a week over four seasons of 13 weeks is the 156 in the text.
    expect(count(m.missing) * 4).toBe(156);
  });

  it("fills the width and height exactly", () => {
    const m = weekMarks({ goal: 2, done: 0, weeks: 13, width: 83, height: 88 });
    expect(m.missing.startsWith("M0 0h40v4h-40z")).toBe(true);
    expect(m.missing.endsWith("M43 84h40v4h-40z")).toBe(true);
  });
});

describe("walkedTo", () => {
  const flow = onboardingFlowSchema.parse({
    version: 1,
    steps: [
      { id: "welcome", type: "info", layout: "welcome", title: "Hi" },
      { id: "reason", type: "text", title: "Why?" },
      { id: "city", type: "text", title: "Where?" },
      { id: "plan", type: "info", layout: "plan", title: "Ready" },
      { id: "signup", type: "signup", title: "Save it" },
    ],
  });
  const path = flow.steps.map((s) => s.id);

  it("shows the sun on the welcome, starts in the dark and reaches the sun with the plan", () => {
    expect(path.map((id) => walkedTo(flow, path, id))).toEqual([1, 0, 0.5, 1, 1]);
  });

  it("walks to the last step when there is no plan", () => {
    const short = path.filter((id) => id !== "plan" && id !== "welcome");
    expect(short.map((id) => walkedTo(flow, short, id))).toEqual([0, 0.5, 1]);
  });
});

describe("daysOfWeek", () => {
  const number = (v: object) => {
    const step = onboardingStepSchema.parse({ id: "days", type: "number", title: "How many?", ...v });
    if (step.type !== "number") throw new Error("not a number step");
    return step;
  };

  it("knows a question about days in a week, with or without none", () => {
    expect(daysOfWeek(number({ min: 0, max: 7, presets: [0, 1, 2, 3, 4, 5, 6, 7] }))).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(daysOfWeek(number({ min: 1, max: 7, presets: [1, 2, 3, 4, 5, 6, 7] }))).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it("leaves every other number to the stepper", () => {
    expect(daysOfWeek(number({ min: 1, max: 14, presets: [1, 2, 3, 4, 5, 6, 7] }))).toBeNull();
    expect(daysOfWeek(number({ min: 3, max: 7, presets: [3, 4, 5, 6, 7] }))).toBeNull();
    expect(daysOfWeek(number({ min: 1, max: 7, presets: [] }))).toBeNull();
  });
});

describe("hasButton", () => {
  const step = (v: object) => onboardingStepSchema.parse({ id: "x", title: "Which one?", ...v });
  const choice = (v: object = {}) => step({ type: "single_choice", options: [{ value: "a", label: "A" }, { value: "b", label: "B" }], ...v });
  const fresh = { answered: false, last: false };

  it("lets the answer to a one-tap question be the way on", () => {
    expect(hasButton(choice(), fresh)).toBe(false);
    expect(hasButton(step({ type: "city" }), fresh)).toBe(false);
    expect(hasButton(step({ type: "number", min: 0, max: 7, presets: [0, 1, 2, 3, 4, 5, 6, 7] }), fresh)).toBe(false);
  });

  it("has one when coming back, when the question may be skipped and when nothing comes after it", () => {
    expect(hasButton(choice(), { answered: true, last: false })).toBe(true);
    expect(hasButton(choice({ required: false }), fresh)).toBe(true);
    expect(hasButton(choice(), { answered: false, last: true })).toBe(true);
  });

  it("always has one everywhere else", () => {
    expect(hasButton(step({ type: "text" }), fresh)).toBe(true);
    expect(hasButton(step({ type: "info" }), fresh)).toBe(true);
    expect(hasButton(step({ type: "number", min: 1, max: 90 }), fresh)).toBe(true);
  });
});

describe("sentences", () => {
  it("splits a text into its sentences and keeps their marks", () => {
    expect(sentences("Train with a squad. Every workout counts! Ready?")).toEqual(["Train with a squad.", "Every workout counts!", "Ready?"]);
    expect(sentences("About 2.5 km a day, e.g. a walk.")).toEqual(["About 2.5 km a day, e.g. a walk."]);
    expect(sentences(undefined)).toEqual([]);
  });
});

describe("planView", () => {
  const today = new Date(2026, 10, 19);

  it("lists only what the person chose, with their name in the title", () => {
    const v = planView(plan, { weekly_commitment: 4, squad: "code", display_name: " Sam " }, "Denver, Colorado", today);
    expect(v.title).toBe("Your plan is ready, Sam");
    expect(v.rows).toEqual([
      { kind: "goal", label: "Weekly goal", value: "4 workouts a week" },
      { kind: "squad", label: "Squad", value: "Join with your invite code" },
      { kind: "city", label: "Competing in", value: "Denver, Colorado" },
      { kind: "season", label: "Season", value: "2 weeks left in the Fall 2026 season" },
    ]);
  });

  it("drops the comma when there is no name, and skips rows without an answer", () => {
    const v = planView(plan, {}, null, today);
    expect(v.title).toBe("Your plan is ready");
    expect(v.rows.map((r) => r.label)).toEqual(["Season"]);
  });
});

describe("parseSavedProgress", () => {
  const saved = JSON.stringify({ flowVersion: 3, stepId: "city", answers: { days_now: 2 } });

  it("restores progress for the same flow version only", () => {
    expect(parseSavedProgress(saved, 3)).toEqual({ flowVersion: 3, stepId: "city", answers: { days_now: 2 } });
    expect(parseSavedProgress(saved, 4)).toBeNull();
  });

  it("ignores missing or damaged data", () => {
    expect(parseSavedProgress(null, 3)).toBeNull();
    expect(parseSavedProgress("{not json", 3)).toBeNull();
    expect(parseSavedProgress(JSON.stringify({ flowVersion: 3, stepId: "x", answers: [] }), 3)).toBeNull();
  });
});

describe("routeAfterOnboarding", () => {
  it("opens Join or Start a squad from the squad answer, otherwise Home", () => {
    expect(routeAfterOnboarding({ squad: "code" })).toBe("/join");
    expect(routeAfterOnboarding({ squad: "start" })).toBe("/create-squad");
    expect(routeAfterOnboarding({ squad: "none" })).toBeNull();
  });
});
