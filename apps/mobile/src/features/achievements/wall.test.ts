import { periodById, type AchievementDefinition, type EarnedAchievement } from "@squad-six/shared";
import { describe, expect, it } from "vitest";
import type { Cabinet } from "./shelf";
import { cupsOf, earnedIn, lineOf, spokenLine, wallOf } from "./wall";

const def = (key: string, kind: AchievementDefinition["kind"], criteria: Record<string, unknown> = {}, more: Partial<AchievementDefinition> = {}): AchievementDefinition => ({
  key, kind, subject: "athlete", exclusive: false, name: key, description: "", criteria, criteria_version: 1, artwork: "", sort: 0, ...more,
});
const award = (definition_key: string, earned_at: string, more: Partial<EarnedAchievement> = {}): EarnedAchievement => ({
  id: `${definition_key} ${earned_at}`, definition_key, criteria_version: 1, earned_at, period_id: null, scope: null, city_id: null, country_code: null, stats: {}, ...more,
});
const defs = new Map(
  [
    def("founding", "special", { limit: 1000 }),
    def("one", "milestone", { accepted_workouts: 1 }),
    def("five", "milestone", { accepted_workouts: 5 }),
    def("ten", "milestone", { accepted_workouts: 10 }),
    def("weeks", "consistency", { weeks_in_a_row: 4 }),
    def("perfect", "monthly_award", { workouts_per_week: 3 }),
    def("rookie", "monthly_award", { measure: "rookie_points" }),
    def("fifty", "milestone", {}, { subject: "squad" }),
    def("gold", "championship", { place_rank: 1 }, { artwork: "trophy:city-1" }),
    def("bronze", "championship", { place_rank: 3 }, { artwork: "trophy:national-3" }),
    def("bronze city", "championship", { place_rank: 3 }, { artwork: "trophy:city-3" }),
    def("later", "championship", { place_rank: 1 }, { artwork: "trophy:world-1" }),
  ].map((d) => [d.key, d]),
);
const cabinet = (...earned: EarnedAchievement[]): Cabinet => ({ defs, earned });
const shape = (sections: ReturnType<typeof wallOf>) => sections.map((s) => [s.title, s.places.map((p) => p.def.key)]);
const open = { progress: { accepted_workouts: 7, weeks_in_a_row: 3 }, month: "2026-12" };

describe("wallOf", () => {
  it("has a place for everything I can still earn, and says how far the next of each row is", () => {
    const wall = wallOf(cabinet(award("one", "2026-12-08T12:00:00Z"), award("five", "2026-12-15T12:00:00Z")), "athlete", open);
    expect(shape(wall)).toEqual([
      ["Workouts", ["one", "five", "ten"]],
      ["Weeks in a row", ["weeks"]],
      ["Monthly awards", ["perfect", "rookie"]],
    ]);
    expect(wall.flatMap((s) => s.places).map((p) => [p.def.key, p.awards.length, p.toward?.done ?? null])).toEqual([
      ["one", 1, null], ["five", 1, null], ["ten", 0, 7], ["weeks", 0, 3], ["perfect", 0, null], ["rookie", 0, null],
    ]);
  });

  it("starts with the monthly awards once there is one, and keeps every time of it in one place", () => {
    const wall = wallOf(cabinet(award("perfect", "2026-11-08T12:00:00Z", { period_id: "2026-10" }), award("perfect", "2026-12-08T12:00:00Z", { period_id: "2026-11" })), "athlete", open);
    expect(wall[0].title).toBe("Monthly awards");
    expect(wall[0].places[0].awards.map((a) => a.period_id)).toEqual(["2026-11", "2026-10"]);
  });

  it("promises no award in a month of practice, and none for a rookie whose first month is over", () => {
    expect(shape(wallOf(cabinet(), "athlete", { ...open, month: null })).map(([title]) => title)).toEqual(["Workouts", "Weeks in a row"]);
    const places = (first: string) => wallOf(cabinet(award("one", first)), "athlete", open).at(-1)!.places.map((p) => p.def.key);
    expect(places("2026-11-20T12:00:00Z")).toEqual(["perfect"]);
    expect(places("2026-12-02T12:00:00Z")).toEqual(["perfect", "rookie"]);
  });

  it("shows the special one only to whoever has it", () => {
    expect(shape(wallOf(cabinet(award("founding", "2026-12-08T12:00:00Z")), "athlete", open)).at(-2)).toEqual(["Special", ["founding"]]);
  });

  it("has only what somebody else earned", () => {
    expect(shape(wallOf(cabinet(award("five", "2026-12-15T12:00:00Z")), "athlete", null))).toEqual([["Workouts", ["five"]]]);
    expect(wallOf(cabinet(), "athlete", null)).toEqual([]);
  });

  it("doesn't mix a squad's with an athlete's", () => {
    expect(shape(wallOf(cabinet(), "squad", { progress: null, month: "2026-12" }))).toEqual([["Workouts", ["fifty"]]]);
  });
});

describe("cupsOf", () => {
  it("goes back season by season, with the best place of each first", () => {
    const won = (key: string, period_id: string, scope: string) => award(key, "2026-12-15T12:00:00Z", { period_id, scope });
    const seasons = cupsOf(cabinet(won("bronze city", "2026-fall", "city"), won("gold", "2026-summer", "city"), won("bronze", "2026-fall", "country"), won("gold", "2026-fall", "city"), won("later", "2026-fall", "city"), award("one", "2026-12-08T12:00:00Z")));
    expect(seasons.map((s) => [s.season, s.cups.map((c) => c.def.key)])).toEqual([
      ["2026-fall", ["gold", "bronze", "bronze city"]],
      ["2026-summer", ["gold"]],
    ]);
    expect(seasons[0].cups[1].cup).toEqual({ name: "national", metal: 3 });
  });
});

describe("earnedIn", () => {
  const won = (key: string, period_id: string, scope: "city" | "country" | null = null) => award(key, "2026-12-14T12:00:00Z", { period_id, scope });
  const all = cabinet(
    won("bronze city", "2026-fall", "city"), won("gold", "2026-fall", "city"), won("gold", "2026-summer", "city"),
    won("perfect", "2026-10"), won("perfect", "2026-09"), won("rookie", "2026-12"),
    award("five", "2026-09-20T12:00:00Z"), award("one", "2026-08-30T12:00:00Z"), award("weeks", "2026-11-12T12:00:00Z"), award("founding", "2026-12-03T12:00:00Z"),
  );
  const of = (season: string) => earnedIn(all, periodById(season)).map((p) => [p.def.key, p.awards.length]);

  it("has a season's cups first, then the awards of its months, then what was reached in it", () => {
    expect(of("2026-fall")).toEqual([["gold", 1], ["bronze city", 1], ["perfect", 2], ["five", 1], ["weeks", 1]]);
  });

  it("counts an award to the season of its month, and a milestone to the one it was reached in", () => {
    expect(of("2026-summer")).toEqual([["gold", 1], ["one", 1]]);
    expect(of("2027-winter")).toEqual([["rookie", 1], ["founding", 1]]);
    expect(of("2026-spring")).toEqual([]);
  });
});

describe("the words under a print", () => {
  const place = (awards: EarnedAchievement[], toward: Parameters<typeof lineOf>[0]["toward"] = null) => ({ def: defs.get("ten")!, awards, toward });
  const month = (period_id: string) => award("perfect", "2026-12-08T12:00:00Z", { period_id });
  it("say when it was earned, how often, or how far I am", () => {
    expect(lineOf(place([award("ten", "2026-12-15T12:00:00Z")]))).toBe("Dec 15, 2026");
    expect(lineOf(place([month("2026-11"), month("2026-10")]))).toBe("2 times");
    expect(lineOf(place([], { done: 250, total: 1000, unit: "workouts" }))).toBe("250 of 1,000");
    expect(lineOf(place([], { done: 0, total: 1, unit: "workouts" }))).toBe("Up next");
    expect(lineOf(place([]))).toBeNull();
  });
  it("are whole words for a screen reader", () => {
    expect(spokenLine(place([award("ten", "2026-12-15T12:00:00Z")]))).toBe("Earned, Dec 15, 2026");
    expect(spokenLine(place([], { done: 7, total: 10, unit: "workouts" }))).toBe("Up next, 7 so far, 3 to go");
    expect(spokenLine(place([]))).toBe("Not earned yet");
  });
});
