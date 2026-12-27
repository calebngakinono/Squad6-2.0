import { describe, expect, it } from "vitest";
import { competitionPeriodSchema, groupHallOfFame, type HallOfFameRow } from "./standings";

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

describe("competitionPeriodSchema", () => {
  const month = { id: "2027-01", kind: "month", starts_on: "2027-01-01", ends_on: "2027-01-31", today: "2027-01-04", days_left: 27, status: "active", final_at: "2027-02-09T12:00:00+00:00" };

  it("accepts what the server sends, and drops what the app doesn't use", () => {
    expect(competitionPeriodSchema.parse({ ...month, ranked: false, titles: false, points_paused: false, progress: 0.129, season_type: null })).toEqual({ ...month, ranked: false, titles: false, points_paused: false });
  });

  it("leaves out what an older server doesn't say, instead of guessing it", () => {
    expect(competitionPeriodSchema.parse(month)).toEqual(month);
  });
});
