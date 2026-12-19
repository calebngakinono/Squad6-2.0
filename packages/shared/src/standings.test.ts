import { describe, expect, it } from "vitest";
import { periodById, periodFinalAt } from "./seasons";
import { groupHallOfFame, resultsStatus, type HallOfFameRow } from "./standings";

const row = (period_id: string, board: HallOfFameRow["board"], place_rank: number, name: string): HallOfFameRow => ({
  period_id, period_name: period_id, board, place_rank, subject_id: name, name, avatar_path: null, points: 100, place: "Denver",
});

describe("groupHallOfFame", () => {
  it("groups by season in the server's order, squads and athletes apart", () => {
    const seasons = groupHallOfFame([
      row("2027-winter", "squads", 1, "A"),
      row("2027-winter", "athletes", 1, "x"),
      row("2027-winter", "athletes", 2, "y"),
      row("2026-fall", "athletes", 1, "z"),
    ]);
    expect(seasons.map((s) => s.periodId)).toEqual(["2027-winter", "2026-fall"]);
    expect(seasons[0].squads.map((r) => r.name)).toEqual(["A"]);
    expect(seasons[0].athletes.map((r) => r.name)).toEqual(["x", "y"]);
    expect(seasons[1].squads).toEqual([]);
  });
});

describe("resultsStatus", () => {
  const fall = periodById("2026-fall");
  it("says nothing while the season runs", () => {
    expect(resultsStatus(fall, periodFinalAt(fall), false, "2026-11-30")).toBeNull();
  });
  it("is provisional until the close, then final", () => {
    expect(resultsStatus(fall, periodFinalAt(fall), false, "2026-12-02")).toBe("Provisional until Dec 15");
    expect(resultsStatus(fall, periodFinalAt(fall), true, "2026-12-20")).toBe("Final results");
  });
});
