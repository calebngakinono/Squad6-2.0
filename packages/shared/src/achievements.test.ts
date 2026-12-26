import { describe, expect, it } from "vitest";
import { awardPeriod, awardPlace, nextAchievement, progressToward, statOf, type AchievementDefinition } from "./achievements";

const def = (key: string, kind: AchievementDefinition["kind"], criteria: Record<string, number>): AchievementDefinition => ({
  key, kind, subject: "athlete", exclusive: false, name: key, description: "", criteria, criteria_version: 1, artwork: "", sort: 0,
});
const DEFS = [
  def("workouts_1", "milestone", { accepted_workouts: 1 }),
  def("workouts_5", "milestone", { accepted_workouts: 5 }),
  def("workouts_10", "milestone", { accepted_workouts: 10 }),
  def("streak_4", "consistency", { weeks_in_a_row: 4, workouts_per_week: 2 }),
  def("founding_athlete", "special", { limit: 1000 }),
];

const at = (accepted_workouts: number, weeks_in_a_row: number) => ({ accepted_workouts, weeks_in_a_row });

describe("progressToward", () => {
  it("counts workouts for a milestone and weeks for a run", () => {
    expect(progressToward(DEFS[2], at(6, 3))).toEqual({ done: 6, total: 10, unit: "workouts" });
    expect(progressToward(DEFS[3], at(6, 3))).toEqual({ done: 3, total: 4, unit: "weeks" });
  });
  it("never says more than all of it", () => {
    expect(progressToward(DEFS[2], at(34, 9))).toEqual({ done: 10, total: 10, unit: "workouts" });
  });
  it("says nothing about what isn't counted up to, or about a squad's", () => {
    expect(progressToward(DEFS[4], at(6, 3))).toBeNull();
    expect(progressToward({ ...DEFS[2], subject: "squad" }, at(6, 3))).toBeNull();
    expect(progressToward(def("odd", "milestone", {}), at(6, 3))).toBeNull();
  });
});

describe("nextAchievement", () => {
  const next = (earned: string[], p: ReturnType<typeof at>) => nextAchievement(DEFS, new Set(earned), p);
  it("starts with the first workout", () => {
    expect(next([], at(0, 0))).toEqual({ def: DEFS[0], toward: { done: 0, total: 1, unit: "workouts" } });
  });
  it("picks whichever is closer, skipping what's earned", () => {
    expect(next(["workouts_1", "workouts_5"], at(6, 3))?.def.key).toBe("streak_4");
    expect(next(["workouts_1", "workouts_5"], at(9, 3))?.toward.unit).toBe("workouts");
  });
  it("is null when everything counted is earned", () => {
    expect(next(["workouts_1", "workouts_5", "workouts_10", "streak_4"], at(40, 9))).toBeNull();
  });
});

describe("statOf", () => {
  it("reads a number and nothing else", () => {
    expect(statOf({ points: 1840 }, "points")).toBe(1840);
    expect(statOf({ points: "1840" }, "points")).toBeNull();
    expect(statOf({ points: NaN }, "points")).toBeNull();
    expect(statOf({}, "points")).toBeNull();
  });
});

describe("where and when an award was won", () => {
  it("says the month or season and the place by themselves", () => {
    expect(awardPeriod({ period_id: "2026-fall" })).toBe("Fall 2026");
    expect(awardPeriod({ period_id: "2026-10" })).toBe("October 2026");
    expect(awardPeriod({ period_id: null })).toBeNull();
    expect(awardPeriod({ period_id: "nonsense" })).toBeNull();
    expect(awardPlace({ stats: { place: "Denver" } })).toBe("Denver");
    expect(awardPlace({ stats: { place: "" } })).toBeNull();
    expect(awardPlace({ stats: { place: 7 } })).toBeNull();
  });
});
