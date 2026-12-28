import type { LeaderboardRow } from "@squad-six/shared";
import { describe, expect, test } from "vitest";
import { competition, completedDates, resultLabel, trainingState } from "./presentation";

describe("Home training priority", () => {
  test("does not offer a second start during hydration", () => {
    expect(trainingState(false, null, "train")).toBe("loading");
    expect(trainingState(true, null)).toBe("setup");
    expect(trainingState(true, "cancelled", "train")).toBe("train");
  });
  test.each(["active", "paused", "finished"] as const)("a saved %s session supersedes the program", (state) => {
    expect(trainingState(true, state, "rest")).toBe(state);
    expect(trainingState(true, state)).toBe(state);
  });
  test.each(["first", "train", "missed", "rest", "done", "returning"] as const)("defers to the program's %s state", (state) => {
    expect(trainingState(true, null, state)).toBe(state);
  });
  test("points are shown only on an accepted result", () => {
    expect(resultLabel({ status: "accepted", total: 57 })).toBe("+57 pts");
    expect(resultLabel({ status: "needs_review", total: 57 })).toBe("In review");
    for (const status of ["merged", "recorded", "expired", "rejected", "submitted"]) {
      expect(resultLabel({ status, total: 500 })).not.toContain("500");
    }
  });
});

describe("accountability", () => {
  const goal = { week_start: "2026-12-28", days_this_week: 2 };
  test("shows server-confirmed dates only, with one mark per day across New Year", () => {
    const history = ["2026-12-27", "2026-12-28", "2026-12-28", "2027-01-03", "2027-01-04"].map((local_date) => ({ local_date, state: "accepted" }));
    expect(completedDates(goal, history)).toEqual(["2026-12-28", "2027-01-03"]);
    expect(completedDates(goal, [...history,
      { local_date: "2027-01-02", state: "rejected" }, { local_date: "2027-01-01", state: "expired" },
    ])).toEqual(["2026-12-28", "2027-01-03"]);
    expect(completedDates(goal, history.slice(0, 2))).toBeNull();
    expect(completedDates(goal, null)).toBeNull();
    expect(completedDates({ ...goal, days_this_week: 0 }, [])).toEqual([]);
  });
});

describe("my squad's place and mine", () => {
  const row = (rank: number | null, name: string, points: number, more: Partial<LeaderboardRow> = {}): LeaderboardRow => ({
    rank, subject_id: name, name, avatar_path: null, city: "Denver, Colorado", country: "United States", points, members: null, is_ranked: rank !== null,
    is_me: false, previous_rank: null, points_to_next: null, total_ranked: 9, period_id: "2027-winter", period_name: "Winter 2027", period_kind: "season", ...more,
  });
  const me = row(3, "me", 94, { is_me: true, points_to_next: 17 });
  const people = [row(2, "Skye", 110), me];
  const team = row(1, "s", 320, { is_me: true, members: 6 });
  const teams = [team, row(2, "Mile High Six", 280, { members: 5 })];

  test("uses the server's season and gap, also on a phone in a different season", () => {
    const result = competition(people, teams, null, "s", "2027-spring");
    expect(result.title).toBe("Denver standings");
    expect(result.period.id).toBe("2027-winter");
    expect(result.athlete).toEqual({ row: me, note: "17 more to pass Skye" });
    expect(result.squad).toEqual({ row: team, note: "40 ahead of Mile High Six" });
  });
  test("keeps the squad's city and mine apart", () => {
    const result = competition(people, [{ ...team, city: "Austin, Texas" }], null, "s", "2027-winter");
    expect(result.title).toBe("City standings");
    expect(result.athlete?.note).toBe("Denver ∙ 17 more to pass Skye");
    expect(result.squad?.note).toBe("Austin");
  });
  test("never combines another squad or season", () => {
    expect(competition([], teams, null, undefined, "2027-winter").squad).toBeNull();
    expect(competition(people.map((r) => ({ ...r, period_id: "2027-spring" })), teams, null, "s", "2027-winter").squad).toBeNull();
    expect(competition(null, null, { period_name: "Winter 2027", season_points: 35 }, undefined, "2027-spring").points).toBeNull();
  });
  test("says why there is no place yet, and never makes one up", () => {
    const unranked = competition([row(null, "me", 0, { is_me: true })], [row(null, "s", 90, { is_me: true, members: 2 })], null, "s", "2027-winter");
    expect(unranked.athlete).toMatchObject({ row: { rank: null, points: 0 }, note: "One counted workout puts you on the board" });
    expect(unranked.squad?.note).toBe("2 more athletes to be ranked");
  });
  test("without a city, shows my own points and asks for one; without an answer, only the points", () => {
    const mine = { period_name: "Winter 2027", season_points: 35 };
    expect(competition([], null, mine, undefined, "2027-winter")).toMatchObject({ athlete: null, points: 35, noCity: true });
    expect(competition(null, null, mine, undefined, "2027-winter")).toMatchObject({ athlete: null, points: 35, noCity: false });
  });
});
