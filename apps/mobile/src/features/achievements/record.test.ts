import type { AchievementDefinition, EarnedAchievement } from "@squad-six/shared";
import { describe as group, expect, it } from "vitest";
import { cardOf, describe, factsOf, holders, lineOf, otherTimes, plaqueOf, soFar, tieOf, whenOf } from "./record";

const award = (over: Partial<EarnedAchievement> = {}): EarnedAchievement => ({
  id: "a",
  definition_key: "workouts_25",
  criteria_version: 1,
  earned_at: "2026-12-04T18:20:00Z",
  period_id: null,
  scope: null,
  city_id: null,
  country_code: null,
  stats: {},
  ...over,
});
const def = (description: string, over: Partial<AchievementDefinition> = {}) => ({ description, ...over }) as AchievementDefinition;

group("on a picture and in a post", () => {
  const title = { award: award({ id: "t", period_id: "2026-fall", stats: { place: "Denver", points: 2486 } }), def: def("", { name: "City Champion", artwork: "trophy:city-1" }) };

  it("says what it is, where and when, and whose if it is a squad's", () => {
    const mine = cardOf({ ...title, owner: { kind: "athlete", id: "me" } }, "Ana");
    expect(mine).toEqual({ achievement: "t", name: "City Champion", artwork: "trophy:city-1", earned_at: title.award.earned_at, period_id: "2026-fall", place: "Denver" });
    expect(lineOf(mine)).toBe("Denver, Fall 2026");
    expect(cardOf({ ...title, owner: { kind: "squad", id: "s" } }, "Early Birds").squad).toEqual({ id: "s", name: "Early Birds" });
  });

  it("says a founding athlete's number", () => {
    const card = cardOf({ award: award({ stats: { number: 12, limit: 1000 } }), def: def(""), owner: { kind: "athlete", id: "me" } }, "Ana");
    expect(lineOf(card)).toBe("No. 12 ∙ December 4, 2026");
  });
});

group("whenOf", () => {
  it("is the day of the workout that earned it", () => {
    expect(whenOf(award())).toBe("December 4, 2026");
  });
  it("is the place with its month or season for what those decide", () => {
    expect(whenOf(award({ period_id: "2026-11", stats: { place: "Denver" } }))).toBe("Denver, November 2026");
    expect(whenOf(award({ period_id: "2026-fall", stats: { place: "United States" } }))).toBe("United States, Fall 2026");
    expect(whenOf(award({ period_id: "2026-11" }))).toBe("November 2026");
  });
  it("falls back to the day when the period makes no sense", () => {
    expect(whenOf(award({ period_id: "nonsense" }))).toBe("December 4, 2026");
  });
});

group("otherTimes", () => {
  it("are the same achievement on other days, the last one first", () => {
    const at = (id: string, earned_at: string, definition_key = "streak_4") => award({ id, earned_at, definition_key });
    const all = [at("a", "2026-06-01T10:00:00Z"), at("b", "2026-12-01T10:00:00Z"), at("c", "2026-09-01T10:00:00Z"), at("d", "2026-10-01T10:00:00Z", "streak_8")];
    expect(otherTimes(all, all[1]).map(({ id }) => id)).toEqual(["c", "a"]);
    expect(otherTimes(all, all[3])).toEqual([]);
  });
});

group("describe", () => {
  it("doesn't tell me that somebody else's first workout is mine", () => {
    expect(describe(def("Your first workout that counted for points."), true)).toBe("Your first workout that counted for points.");
    expect(describe(def("Your first workout that counted for points."), false)).toBe("Their first workout that counted for points.");
    expect(describe(def("Ten workouts that counted for points."), false)).toBe("Ten workouts that counted for points.");
  });
  it("speaks to me about my own", () => {
    const most = def("The most points in their city or their country in a month.");
    expect(describe(most, true)).toBe("The most points in your city or your country in a month.");
    expect(describe(most, false)).toBe("The most points in their city or their country in a month.");
  });
});

group("plaqueOf", () => {
  const title = (place_rank: number, subject: "athlete" | "squad" = "athlete") => ({ criteria: { place_rank }, subject }) as unknown as AchievementDefinition;
  it("says the place and how many it was won against", () => {
    expect(plaqueOf(award({ stats: { competitors: 212 } }), title(1))).toBe("First of 212 athletes");
    expect(plaqueOf(award({ stats: { competitors: 38 } }), title(3, "squad"))).toBe("Third of 38 squads");
  });
  it("has the place alone where nobody else was ranked or that isn't known, and nothing without a place", () => {
    expect(plaqueOf(award({ stats: { competitors: 1 } }), title(1, "squad"))).toBe("First place");
    expect(plaqueOf(award(), title(2))).toBe("Second place");
    expect(plaqueOf(award(), { criteria: {}, subject: "athlete" } as unknown as AchievementDefinition)).toBeNull();
  });
});

group("factsOf", () => {
  const said = (over: Partial<EarnedAchievement>, squads = false) => factsOf(award(over), squads).map(({ value, label }) => `${value} ${label}`);
  it("says nothing that the name says already", () => {
    expect(said({ stats: { accepted_workouts: 25 } })).toEqual([]);
    expect(said({ stats: { weeks_in_a_row: 8, workouts_per_week: 2, week_of: "2026-11-23" } })).toEqual([]);
    expect(said({ stats: {} })).toEqual([]);
  });
  it("has the number of one of the first athletes", () => {
    expect(said({ stats: { number: 12, limit: 1000 } })).toEqual(["12 of the first 1,000"]);
  });
  it("has the points of a title and how many it was won against", () => {
    expect(said({ period_id: "2026-fall", stats: { place: "Denver", points: 14210, competitors: 212 } })).toEqual(["14,210 points", "212 athletes ranked"]);
    expect(said({ period_id: "2026-fall", stats: { points: 61200, competitors: 38, members: 6 } }, true)).toEqual(["61,200 points", "38 squads ranked"]);
  });
  it("starts with what the award is for", () => {
    expect(said({ period_id: "2026-11", stats: { points: 2140, improvement: 620, previous_points: 1520, competitors: 64 } })).toEqual(["+620 more than in October", "2,140 points", "64 athletes ranked"]);
    expect(said({ period_id: "2026-01", stats: { improvement: 1, points: 201 } })).toEqual(["+1 more than in December", "201 points"]);
    expect(said({ period_id: "2026-11", stats: { points: 2140, active_days: 19, competitors: 64 } })).toEqual(["19 training days", "2,140 points", "64 athletes ranked"]);
  });
  it("counts the weeks of a month nobody missed", () => {
    expect(said({ period_id: "2026-11", stats: { weeks: 4, workouts_per_week: 3, workouts: 14 } })).toEqual(["14 workouts", "4 full weeks"]);
    expect(said({ period_id: "2026-11", stats: { weeks: 4, members: 6, workouts_per_week: 2 } }, true)).toEqual(["6 members", "4 full weeks"]);
  });
});

group("tieOf", () => {
  it("says who it is shared with, only when it is", () => {
    expect(tieOf(award({ stats: { co_winners: 2 } }), false)).toBe("Shared with 1 other athlete, on the same points.");
    expect(tieOf(award({ stats: { co_winners: 3 } }), true)).toBe("Shared with 2 other squads, on the same points.");
    expect(tieOf(award(), false)).toBeNull();
  });
});

group("soFar", () => {
  it("says how far I am and what is left", () => {
    expect(soFar({ done: 34, total: 50, unit: "workouts" })).toBe("34 so far, 16 to go");
    expect(soFar({ done: 1, total: 4, unit: "weeks" })).toBe("1 week so far, 3 to go");
    expect(soFar({ done: 3, total: 12, unit: "weeks" })).toBe("3 weeks so far, 9 to go");
  });
  it("has only what is left at the start", () => {
    expect(soFar({ done: 0, total: 1, unit: "workouts" })).toBe("1 workout to go");
    expect(soFar({ done: 0, total: 12, unit: "weeks" })).toBe("12 weeks to go");
    expect(soFar({ done: 0, total: 1000, unit: "workouts" })).toBe("1,000 workouts to go");
  });
});

group("holders", () => {
  it("names who has it", () => {
    const said = (...names: string[]) => holders(names, { too: false });
    expect(said()).toBeNull();
    expect(said("You")).toBe("You have it");
    expect(said("Jules")).toBe("Jules has it");
    expect(said("Jules", "Theo")).toBe("Jules and Theo have it");
    expect(said("You", "Jules", "Theo", "Sam")).toBe("You, Jules, Theo and Sam have it");
    expect(said("Jules", "Theo", "Sam", "Noor", "Eli")).toBe("Jules, Theo, Sam and 2 others have it");
    expect(holders(["Jules"], { too: true })).toBe("Jules has it too");
  });
});
