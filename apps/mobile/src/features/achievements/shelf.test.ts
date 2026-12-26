import type { AchievementDefinition, EarnedAchievement } from "@squad-six/shared";
import { describe, expect, it } from "vitest";
import { shelfOf, underPrint } from "./shelf";

const def = (key: string, kind: AchievementDefinition["kind"]): AchievementDefinition => ({
  key, kind, subject: "squad", exclusive: false, name: key, description: "", criteria: {}, criteria_version: 1, artwork: "", sort: 0,
});
const award = (definition_key: string, earned_at: string, more: Partial<EarnedAchievement> = {}): EarnedAchievement => ({
  id: definition_key + earned_at, definition_key, criteria_version: 1, earned_at, period_id: null, scope: null, city_id: null, country_code: null, stats: {}, ...more,
});
const defs = new Map([def("hundred", "milestone"), def("month", "monthly_award"), def("champion", "championship")].map((d) => [d.key, d]));

describe("shelfOf", () => {
  it("puts titles first, then what came last", () => {
    const earned = [award("hundred", "2026-12-20T10:00:00Z"), award("month", "2026-11-03T10:00:00Z"), award("champion", "2026-09-15T10:00:00Z"), award("month", "2026-12-03T10:00:00Z")];
    expect(shelfOf({ earned, defs }, new Set()).map(({ award: a }) => a.id)).toEqual([
      "champion2026-09-15T10:00:00Z",
      "month2026-12-03T10:00:00Z",
      "month2026-11-03T10:00:00Z",
      "hundred2026-12-20T10:00:00Z",
    ]);
  });
  it("puts what waits to be opened before all of it", () => {
    const earned = [award("hundred", "2026-12-20T10:00:00Z"), award("champion", "2026-09-15T10:00:00Z")];
    expect(shelfOf({ earned, defs }, new Set(["hundred2026-12-20T10:00:00Z"])).map(({ def: d }) => d.key)).toEqual(["hundred", "champion"]);
  });
  it("leaves out what this version of the app doesn't know", () => {
    expect(shelfOf({ earned: [award("something_new", "2026-12-20T10:00:00Z")], defs }, new Set())).toEqual([]);
  });
});

describe("underPrint", () => {
  it("says the place, because the print says when", () => {
    expect(underPrint(award("month", "2026-12-03T10:00:00Z", { period_id: "2026-11", scope: "city", stats: { place: "Denver" } }))).toBe("Denver");
  });
  it("says the month of an award without a place", () => {
    expect(underPrint(award("month", "2026-12-03T10:00:00Z", { period_id: "2026-11" }))).toBe("November 2026");
  });
  it("says the day otherwise", () => {
    expect(underPrint(award("hundred", "2026-12-04T18:00:00Z"))).toBe("Dec 4, 2026");
  });
});
