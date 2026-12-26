import { describe, expect, test } from "vitest";
import { competition, completedDates, memberStatus, resultLabel, rosterToday, squadToday, trainingState } from "./presentation";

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
  test("a teammate's rest or live state cannot be inferred from the viewer's program", () => {
    expect(memberStatus(false, "active", false, true)).toBe("quiet");
    expect(memberStatus(false, "rest", false, false)).toBe("unknown");
    expect(memberStatus(true, "active", false, true)).toBe("training");
    expect(memberStatus(true, "rest", false, true)).toBe("rest");
    expect(memberStatus(true, "rest", true, true)).toBe("done");
    expect(memberStatus(false, "rest", true, true)).toBe("done");
    expect(memberStatus(true, "paused", false, true)).not.toBe("training");
  });
  test("one person with several workouts contributes one check today", () => {
    const row = { user_id: "a", local_date: "2026-12-31" };
    expect([...squadToday([row, row, { user_id: "b", local_date: "2026-12-30" }], row.local_date)]).toEqual(["a"]);
  });
});

describe("the squad today", () => {
  const members = [{ userId: "b", name: "Ben" }, { userId: "me", name: "Maya" }, { userId: "c", name: "Cam" }];
  const day = { userId: "me", avatars: { b: "b.jpg" }, today: "2026-12-25", state: "finished" as const };
  test("puts me first and counts each person who trained today once", () => {
    const activity = ["me", "me", "b"].map((user_id) => ({ user_id, local_date: "2026-12-25" }));
    const { roster, trained } = rosterToday(members, { ...day, activity: [...activity, { user_id: "c", local_date: "2026-12-24" }] });
    expect(roster.map((p) => [p.id, p.status])).toEqual([["me", "done"], ["b", "done"], ["c", "quiet"]]);
    expect(roster[1].path).toBe("b.jpg");
    expect(trained).toBe(2);
  });
  test("claims nothing about anyone when activity couldn't be read", () => {
    const { roster, trained } = rosterToday(members, { ...day, activity: null });
    expect(roster.map((p) => p.status)).toEqual(["unknown", "unknown", "unknown"]);
    expect(trained).toBe(0);
  });
});

describe("competition period and scope", () => {
  const athlete = { period_id: "2027-winter", subject_id: "p", is_me: true, city: "Denver, CO", rank: 3, is_ranked: true, points: 94, points_to_next: 17 };
  const team = { ...athlete, subject_id: "s", rank: 1, points: 320 };
  test("uses the server season and gap even on a phone in a different season", () => {
    const result = competition([athlete], [team], null, "s", "2027-spring");
    expect(result.title).toBe("Denver standings");
    expect(result.period.id).toBe("2027-winter");
    expect(result.pointsToNext).toBe(17);
    expect(result.squad?.rank).toBe(1);
  });
  test("keeps squad and personal home cities separate", () => {
    const result = competition([athlete], [{ ...team, city: "Austin" }], null, "s", "2027-winter");
    expect(result.title).toBe("City standings");
    expect(result.athlete?.place).toBe("Denver");
    expect(result.squad?.place).toBe("Austin");
  });
  test("never combines old squad or previous season results", () => {
    expect(competition([], [team], null, undefined, "2027-winter").squad).toBeNull();
    const result = competition([{ ...athlete, period_id: "2027-spring" }], [team], null, "s", "2027-winter");
    expect(result.squad).toBeNull();
    expect(competition(null, null, { period_name: "Winter 2027", season_points: 35 }, undefined, "2027-spring").athlete).toBeNull();
  });
  test("preserves real zeroes and respects rank visibility", () => {
    const result = competition([{ ...athlete, points: 0, is_ranked: false }], [], null, undefined, "2027-winter");
    expect(result.athlete).toMatchObject({ rank: null, points: 0 });
    expect(result.pointsToNext).toBeNull();
    expect(competition([{ ...athlete, rank: 1 }], [], null, undefined, "2027-winter").pointsToNext).toBeNull();
  });
});
