import { describe, expect, it } from "vitest";
import { canDo, EXERCISES } from "./library";
import {
  ADVANCE_DELAY_MS,
  answersFrom,
  AUTO_ADVANCE,
  DAY_OPTIONS,
  GOALS,
  goalOf,
  isAnswered,
  nextSessionIndex,
  parseProgress,
  parseSetup,
  planSessions,
  progressTotal,
  setupFrom,
  stepPath,
} from "./setup";
import { suggestWorkout, type BuildContext } from "./templates";

let n = 0;
const ctx = (over: Partial<BuildContext> = {}): BuildContext => ({ level: "experienced", unit: "kg", history: new Map(), newId: () => `id${n++}`, ...over });

describe("weekly plans", () => {
  it("has one session per training day, for every goal", () => {
    for (const g of GOALS) for (const d of DAY_OPTIONS) expect(planSessions(g.value, d)).toHaveLength(d);
  });

  it("uses the usual splits", () => {
    expect(planSessions("muscle", 3).map((f) => f.id)).toEqual(["push", "pull", "legs"]);
    expect(planSessions("strength", 3).map((f) => f.id)).toEqual(["lower", "upper", "full"]);
    expect(planSessions("general", 2).map((f) => f.id)).toEqual(["full", "full"]);
    expect(planSessions("endurance", 4).map((f) => f.id)).toEqual(["upper", "lower", "upper", "lower"]);
    expect(planSessions("muscle", 6).map((f) => f.id)).toEqual(["push", "pull", "legs", "push", "pull", "legs"]);
  });

  it("keeps days inside the range", () => {
    expect(planSessions("general", 1)).toHaveLength(2);
    expect(planSessions("general", 9)).toHaveLength(6);
  });

  it("builds every session from library exercises the equipment allows", () => {
    const names = new Set(EXERCISES.map((e) => e.name));
    for (const access of ["gym", "dumbbells", "bodyweight"] as const) {
      for (const g of GOALS) {
        for (const f of planSessions(g.value, 5)) {
          const plan = suggestWorkout(f, access, ctx({ goal: g.value }));
          expect(plan.items.length).toBeGreaterThan(0);
          for (const item of plan.items) {
            expect(names.has(item.name)).toBe(true);
            expect(canDo(EXERCISES.find((e) => e.name === item.name)!, access)).toBe(true);
          }
        }
      }
    }
  });
});

describe("next session in the plan", () => {
  it("starts at the first session", () => {
    expect(nextSessionIndex(3, null, null)).toBe(0);
    expect(nextSessionIndex(3, null, 5000)).toBe(0);
  });

  it("moves on once a workout is logged after the session was started", () => {
    expect(nextSessionIndex(3, { index: 0, at: 1000 }, 1500)).toBe(1);
    expect(nextSessionIndex(3, { index: 2, at: 1000 }, 1500)).toBe(0); // wraps to the start of the week
  });

  it("stays on the session when nothing was logged since starting it", () => {
    expect(nextSessionIndex(3, { index: 1, at: 1000 }, 900)).toBe(1);
    expect(nextSessionIndex(3, { index: 1, at: 1000 }, null)).toBe(1);
  });

  it("copes with a plan that got shorter", () => {
    expect(nextSessionIndex(2, { index: 4, at: 1000 }, null)).toBe(0);
  });
});

describe("setup questions", () => {
  it("asks goal, days and a review with a plan, or today's focus without one", () => {
    expect(stepPath({})).toEqual(["access", "level", "plan"]);
    expect(stepPath({ wantsPlan: true })).toEqual(["access", "level", "plan", "goal", "days", "review"]);
    expect(stepPath({ wantsPlan: false })).toEqual(["access", "level", "plan", "focus"]);
    expect(stepPath({ wantsPlan: true }, true)).toEqual(["focus"]);
  });

  it("knows which questions are answered", () => {
    expect(isAnswered("plan", { wantsPlan: false })).toBe(true);
    expect(isAnswered("focus", {})).toBe(false);
    expect(isAnswered("focus", { focus: null })).toBe(true); // "Pick my own exercises"
    expect(isAnswered("review", { goal: "muscle" })).toBe(false);
  });

  it("turns answers into a setup", () => {
    expect(setupFrom({ wantsPlan: true, goal: "strength", days: 4 })).toEqual({ mode: "plan", goal: "strength", days: 4 });
    expect(setupFrom({ wantsPlan: false, focus: "legs" })).toEqual({ mode: "free", focus: "legs" });
    expect(setupFrom({ wantsPlan: false, focus: null })).toEqual({ mode: "free", focus: null });
    expect(setupFrom({ wantsPlan: true, goal: "strength" })).toBeNull();
    expect(setupFrom({})).toBeNull();
  });

  it("starts Change setup from what was chosen", () => {
    expect(answersFrom({ access: "dumbbells", level: "new", setup: { mode: "plan", goal: "general", days: 3 } })).toEqual({
      access: "dumbbells",
      level: "new",
      wantsPlan: true,
      goal: "general",
      days: 3,
    });
    // First time: the default equipment isn't an answer yet.
    expect(answersFrom({ access: "gym", level: null, setup: null })).toEqual({});
  });

  it("uses the plan's goal for suggestions", () => {
    expect(goalOf({ mode: "plan", goal: "endurance", days: 3 })).toBe("endurance");
    expect(goalOf({ mode: "free", focus: "push" })).toBeUndefined();
    expect(goalOf(null)).toBeUndefined();
  });
});

describe("reading the saved setup", () => {
  it("accepts the shapes it wrote", () => {
    expect(parseSetup({ mode: "plan", goal: "muscle", days: 3 })).toEqual({ mode: "plan", goal: "muscle", days: 3 });
    expect(parseSetup({ mode: "free", focus: "chest" })).toEqual({ mode: "free", focus: "chest" });
    expect(parseSetup({ mode: "free", focus: null })).toEqual({ mode: "free", focus: null });
    expect(parseProgress({ index: 2, at: 123 })).toEqual({ index: 2, at: 123 });
  });

  it("ignores anything else", () => {
    expect(parseSetup(undefined)).toBeNull();
    expect(parseSetup({ mode: "plan", goal: "bulk", days: 3 })).toBeNull();
    expect(parseSetup({ mode: "free", focus: "nope" })).toBeNull();
    expect(parseSetup("plan")).toBeNull();
    expect(parseProgress({ index: -1, at: 1 })).toBeNull();
    expect(parseProgress({ index: 1.5, at: 1 })).toBeNull();
  });
});

describe("setup pacing", () => {
  it("moves on by itself only for short either/or questions, after a visible beat", () => {
    expect([...AUTO_ADVANCE].sort()).toEqual(["access", "level", "plan"]);
    expect(ADVANCE_DELAY_MS).toBeGreaterThanOrEqual(300);
  });

  it("counts the longer route until the plan question is answered, so progress never runs backwards", () => {
    expect(progressTotal({})).toBe(6);
    expect(progressTotal({ access: "gym", level: "new" })).toBe(6);
    expect(progressTotal({ wantsPlan: true })).toBe(6);
    expect(progressTotal({ wantsPlan: false })).toBe(4);
    expect(progressTotal({}, true)).toBe(1);
  });
});
