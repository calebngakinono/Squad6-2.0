import { describe, expect, it } from "vitest";
import {
  ADVANCE_DELAY_MS,
  answersFrom,
  AUTO_ADVANCE,
  goalOf,
  isAnswered,
  nextSessionIndex,
  planFinishes,
  parseProgress,
  parseSetup,
  progressTotal,
  setupFrom,
  stepPath,
  type Answers,
} from "./setup";

describe("next session in the plan", () => {
  it("starts at the first session", () => {
    expect(nextSessionIndex(3, null, [])).toBe(0);
    expect(nextSessionIndex(3, null, [5000])).toBe(0);
  });

  it("moves on once a gym workout is finished after the session was started", () => {
    expect(nextSessionIndex(3, { index: 0, at: 1000 }, [1500])).toBe(1);
    expect(nextSessionIndex(3, { index: 2, at: 1000 }, [1500])).toBe(0); // wraps to the start of the week
  });

  it("counts every workout finished since, including ones trained elsewhere", () => {
    // Set up on day 1, then three gym workouts (e.g. two imported from Apple Health): day 4 is next.
    expect(nextSessionIndex(6, { index: 0, at: 1000 }, [4000, 3000, 2000])).toBe(3);
    expect(nextSessionIndex(6, { index: 0, at: 1000 }, [4000, 3000, 900])).toBe(2); // one was before the plan
  });

  it("stays on the session when nothing was finished since starting it", () => {
    expect(nextSessionIndex(3, { index: 1, at: 1000 }, [900])).toBe(1);
    expect(nextSessionIndex(3, { index: 1, at: 1000 }, [])).toBe(1);
  });

  it("copes with a plan that got shorter", () => {
    expect(nextSessionIndex(2, { index: 4, at: 1000 }, [])).toBe(0);
  });
});

describe("gym workouts that move the plan on", () => {
  const at = (iso: string) => Date.parse(iso);
  it("counts logged sets at any length and other workouts from 10 minutes", () => {
    const sessions = [
      { id: "live-sets", ended_at: "2026-12-08T10:05:00Z", active_seconds: 120 },
      { id: "imported", ended_at: "2026-12-07T10:00:00Z", active_seconds: 3600 },
      { id: "mis-tap", ended_at: "2026-12-06T10:00:00Z", active_seconds: 18 },
      { id: "no-sets", ended_at: "2026-12-05T10:00:00Z", active_seconds: 1500 },
      { id: "open", ended_at: null, active_seconds: null },
    ];
    expect(planFinishes(sessions, new Set(["live-sets"]))).toEqual([at("2026-12-08T10:05:00Z"), at("2026-12-07T10:00:00Z"), at("2026-12-05T10:00:00Z")]);
  });
});

describe("setup questions", () => {
  const full: Answers = { method: "gym", access: "gym", level: "beginner", goal: "general", weekdays: [1, 3, 5], minutes: 45, split: "auto", priorities: [], limitations: [] };

  it("asks how they train, experience, goal, days, minutes, split, priorities and limitations, then a review", () => {
    expect(stepPath({})).toEqual(["method", "access", "level", "goal", "days", "minutes", "split", "priorities", "limitations", "review"]);
    // Bodyweight asks which equipment they have instead of what's in the gym.
    expect(stepPath({ method: "bodyweight" })[1]).toBe("equipment");
    // Two days only works one way, so there's no split question.
    expect(stepPath({ weekdays: [2, 5] })).not.toContain("split");
    expect(stepPath({ weekdays: [1, 2, 4, 5] })).toContain("split");
    expect(stepPath({}, true)).toEqual(["focus"]);
  });

  it("knows which questions are answered", () => {
    expect(isAnswered("equipment", { equipment: [] })).toBe(true); // "No equipment" is an answer
    expect(isAnswered("priorities", { priorities: [] })).toBe(true); // "No preference"
    expect(isAnswered("limitations", {})).toBe(false);
    expect(isAnswered("days", { weekdays: [1] })).toBe(false); // at least two
    expect(isAnswered("days", { weekdays: [0, 1, 2, 3, 4, 5, 6] })).toBe(false); // a rest day, always
    expect(isAnswered("days", { weekdays: [1, 4] })).toBe(true);
    expect(isAnswered("priorities", { priorities: ["chest", "back", "arms"] })).toBe(false); // up to two
    expect(isAnswered("focus", { focus: null })).toBe(true); // "Pick my own exercises"
    expect(isAnswered("review", full)).toBe(true);
  });

  it("turns answers into a setup, with the days counted from the weekdays", () => {
    expect(setupFrom({ ...full, weekdays: [5, 1, 3] })).toEqual({
      mode: "plan", goal: "general", days: 3, weekdays: [1, 3, 5], minutes: 45, split: "auto", priorities: [], limitations: [],
    });
    expect(setupFrom({ ...full, minutes: undefined })).toBeNull();
    // A split the days don't offer falls back to the recommended one.
    expect(setupFrom({ ...full, weekdays: [1, 4], split: "ppl" })?.split).toBe("auto");
  });

  it("starts Change setup from what was chosen", () => {
    const setup = setupFrom(full)!;
    expect(answersFrom({ access: "gym", level: "beginner", setup, method: "gym", equipment: [] })).toEqual(full);
    // First time: nothing is an answer yet.
    expect(answersFrom({ access: "gym", level: null, setup: null, method: "gym", equipment: [] })).toEqual({});
    // A setup from before weekdays were asked: the days spread over the week.
    expect(answersFrom({ access: "gym", level: null, setup: { mode: "plan", goal: "muscle", days: 3 }, method: "gym", equipment: [] }).weekdays).toEqual([1, 3, 5]);
  });

  it("uses the program's goal for suggestions", () => {
    expect(goalOf(setupFrom(full))).toBe("general");
    expect(goalOf(null)).toBeUndefined();
  });
});

describe("reading the saved setup", () => {
  it("accepts what it writes and what older versions wrote", () => {
    expect(parseSetup(setupFrom(full()))).toEqual(setupFrom(full()));
    expect(parseSetup({ mode: "plan", goal: "muscle", days: 3 })).toEqual({ mode: "plan", goal: "muscle", days: 3 });
    expect(parseSetup({ mode: "plan", goal: "endurance", days: 3 })).toEqual({ mode: "plan", goal: "fat_loss", days: 3 });
    expect(parseProgress({ index: 2, at: 123 })).toEqual({ index: 2, at: 123 });
  });

  it("ignores anything else, including the no-plan mode from before programs (asked again)", () => {
    expect(parseSetup(undefined)).toBeNull();
    expect(parseSetup({ mode: "plan", goal: "bulk", days: 3 })).toBeNull();
    expect(parseSetup({ mode: "free", focus: "chest" })).toBeNull();
    expect(parseSetup({ mode: "plan", goal: "muscle", days: 3, minutes: 50 })).toBeNull();
    expect(parseProgress({ index: -1, at: 1 })).toBeNull();
  });
});

function full(): Answers {
  return { method: "gym", access: "gym", level: "beginner", goal: "general", weekdays: [1, 3, 5], minutes: 45, split: "auto", priorities: [], limitations: [] };
}

describe("setup pacing", () => {
  it("moves on by itself only for one-tap questions, after a visible beat", () => {
    expect([...AUTO_ADVANCE].sort()).toEqual(["access", "level", "method", "minutes"]);
    expect(ADVANCE_DELAY_MS).toBeGreaterThanOrEqual(300);
  });

  it("counts every question, the split until the days rule it out", () => {
    expect(progressTotal({})).toBe(10);
    expect(progressTotal({ weekdays: [1, 4] })).toBe(9);
    expect(progressTotal({}, true)).toBe(1);
  });
});
