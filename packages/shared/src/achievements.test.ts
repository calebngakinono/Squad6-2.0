import { describe, expect, it } from "vitest";
import { awardContext, awardPeriod, awardPlace, nextAchievement, statLines, type AchievementDefinition } from "./achievements";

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

describe("nextAchievement", () => {
  it("starts with the first workout", () => {
    expect(nextAchievement(DEFS, new Set(), { accepted_workouts: 0, weeks_in_a_row: 0 })).toEqual({ key: "workouts_1", name: "workouts_1", remaining: 1, unit: "workouts" });
  });
  it("picks whichever is closer, skipping what's earned", () => {
    expect(nextAchievement(DEFS, new Set(["workouts_1", "workouts_5"]), { accepted_workouts: 6, weeks_in_a_row: 3 })?.key).toBe("streak_4");
    expect(nextAchievement(DEFS, new Set(["workouts_1", "workouts_5"]), { accepted_workouts: 9, weeks_in_a_row: 3 })?.unit).toBe("workouts");
  });
  it("is null when everything counted is earned", () => {
    expect(nextAchievement(DEFS, new Set(["workouts_1", "workouts_5", "workouts_10", "streak_4"]), { accepted_workouts: 40, weeks_in_a_row: 9 })).toBeNull();
  });
});

describe("statLines", () => {
  it("says the numbers in words, ignoring unknown ones", () => {
    expect(statLines({ weeks_in_a_row: 4, workouts_per_week: 2, week_of: "2026-12-21", other: 3 })).toEqual(["4 weeks in a row", "at least 2 workouts each week"]);
    expect(statLines({ number: 12, limit: 1000 })).toEqual(["Number 12", "of the first 1,000"]);
  });
});

describe("monthly awards", () => {
  it("says the numbers behind an award", () => {
    expect(statLines({ place: "Denver", points: 1000, competitors: 10, co_winners: 2 })).toEqual([
      "1,000 points",
      "10 ranked competitors",
      "Shared by 2 winners (an exact tie)",
    ]);
    expect(statLines({ weeks: 4, workouts_per_week: 3, workouts: 15 })).toEqual([
      "at least 3 workouts each week",
      "every week of the month (4)",
      "15 workouts that counted",
    ]);
  });
  it("says when and where it was won", () => {
    expect(awardContext({ period_id: "2026-10", scope: "city", stats: { place: "Denver" } })).toBe("October 2026 · Denver");
    expect(awardContext({ period_id: "2026-10", scope: "country", stats: { place: "United States" } })).toBe("October 2026 · United States (national)");
    expect(awardContext({ period_id: "2026-10", scope: null, stats: {} })).toBe("October 2026");
    expect(awardContext({ period_id: null, scope: null, stats: {} })).toBeNull();
    expect(awardContext({ period_id: "nonsense", scope: null, stats: {} })).toBeNull();
  });
  it("says the month or season and the place by themselves", () => {
    expect(awardPeriod({ period_id: "2026-fall" })).toBe("Fall 2026");
    expect(awardPeriod({ period_id: null })).toBeNull();
    expect(awardPeriod({ period_id: "nonsense" })).toBeNull();
    expect(awardPlace({ stats: { place: "Denver" } })).toBe("Denver");
    expect(awardPlace({ stats: { place: "" } })).toBeNull();
    expect(awardPlace({ stats: { place: 7 } })).toBeNull();
  });
});
