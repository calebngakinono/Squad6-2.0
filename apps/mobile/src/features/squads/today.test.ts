import type { WeekGoalRow } from "@squad-six/shared";
import { describe, expect, test } from "vitest";
import { dayOfWeek, lampsOf, memberStatus, rosterToday, squadTodayLine, squadWeek, together } from "./today";

const did = (user_id: string, local_date = "2026-12-25", more: object = {}) => ({ user_id, local_date, status: "accepted", activity: "strength", activity_name: null, active_minutes: 47, ...more });

describe("the squad today", () => {
  const members = [{ userId: "b", name: "Ben" }, { userId: "me", name: "Maya" }, { userId: "c", name: "Cam" }];
  const day = { userId: "me", avatars: { b: "b.jpg" }, today: "2026-12-25", state: "finished" as const };

  test("a teammate's rest or live state cannot be inferred from the viewer's program", () => {
    expect(memberStatus(false, "active", false, true)).toBe("quiet");
    expect(memberStatus(false, "rest", false, false)).toBe("unknown");
    expect(memberStatus(true, "active", false, true)).toBe("training");
    expect(memberStatus(true, "rest", false, true)).toBe("rest");
    expect(memberStatus(true, "rest", true, true)).toBe("done");
    expect(memberStatus(false, "rest", true, true)).toBe("done");
    expect(memberStatus(true, "paused", false, true)).not.toBe("training");
  });

  test("puts me first, says what each did, and counts someone with two workouts once", () => {
    const activity = [did("b", undefined, { activity: "run", active_minutes: 72 }), did("me"), did("me"), did("c", "2026-12-24")];
    const { roster, trained } = rosterToday(members, { ...day, activity });
    expect(roster.map((p) => [p.id, p.status, p.detail])).toEqual([["me", "done", "2 workouts"], ["b", "done", "Run ∙ 1 h 12 min"], ["c", "quiet", "Not yet"]]);
    expect(roster[1].path).toBe("b.jpg");
    expect(trained).toBe(2);
  });

  test("calls an imported workout by its own name", () => {
    expect(rosterToday(members, { ...day, activity: [did("b", undefined, { activity: "other", activity_name: "Basketball" })] }).roster[1].detail).toBe("Basketball ∙ 47 min");
  });

  test("leaves out a workout that a review turned down", () => {
    const { roster, trained } = rosterToday(members, { ...day, activity: [did("b", undefined, { status: "rejected" })] });
    expect([roster[1].status, trained]).toEqual(["quiet", 0]);
  });

  test("claims nothing about anyone when activity couldn't be read", () => {
    const { roster, trained } = rosterToday(members, { ...day, activity: null });
    expect(roster.map((p) => [p.status, p.detail])).toEqual([["unknown", undefined], ["unknown", undefined], ["unknown", undefined]]);
    expect(trained).toBe(0);
  });

  test("lights a lantern for each who trained and leaves a hook for each open place", () => {
    expect(lampsOf([{ status: "done" }, { status: "training" }, { status: "quiet" }])).toEqual(["lit", "out", "out", "open", "open", "open"]);
  });

  test("says how many have trained", () => {
    expect([squadTodayLine(0, 6), squadTodayLine(3, 6), squadTodayLine(6, 6), squadTodayLine(2, 2)]).toEqual([
      "Nobody has trained yet today",
      "3 of 6 trained today",
      "All six of you trained today",
      "Both of you trained today",
    ]);
    expect(squadTodayLine(1, 1)).toBeNull();
  });
});

describe("the squad's week", () => {
  test("begins on a Monday", () => {
    expect(["2026-12-21", "2026-12-25", "2026-12-27", "2026-12-28"].map(dayOfWeek)).toEqual([0, 4, 6, 0]);
  });

  const goal = (user_id: string, weekly_goal: number | null, days_this_week: number, week_start = "2026-12-21"): WeekGoalRow => ({ user_id, display_name: user_id, is_me: user_id === "me", weekly_goal, days_this_week, week_start });

  test("marks the days, and what is still ahead", () => {
    const [me, ben] = squadWeek([goal("me", 3, 2), goal("ben", null, 0)], [did("me", "2026-12-21"), did("me", "2026-12-21"), did("me", "2026-12-23"), did("me", "2026-12-20")], "2026-12-25");
    expect(me.marks).toEqual(["done", "past", "done", "past", "ahead", "ahead", "ahead"]);
    expect([me.mine, me.days, me.goal, me.partly]).toEqual([true, 2, 3, false]);
    expect(ben.marks).toEqual(["past", "past", "past", "past", "ahead", "ahead", "ahead"]);
  });

  test("keeps the server's count for someone who joined in the middle of the week", () => {
    const [cam] = squadWeek([goal("cam", 4, 3)], [did("cam", "2026-12-24"), did("cam", "2026-12-23", { status: "rejected" })], "2026-12-25");
    expect(cam.marks.filter((m) => m === "done")).toHaveLength(1);
    expect([cam.days, cam.partly]).toEqual([3, true]);
  });

  test("uses each member's own week, where Monday may have come already", () => {
    expect(squadWeek([goal("tokyo", 3, 0, "2026-12-28")], [did("tokyo", "2026-12-27")], "2026-12-27")[0].marks).toEqual(Array(7).fill("ahead"));
  });

  test("adds up what everyone set out to do, without extra days hiding a missing one", () => {
    expect(together([{ goal: 3, days: 5 }, { goal: 4, days: 1 }, { goal: null, days: 6 }])).toEqual({ days: 4, goal: 7 });
    expect(together([{ goal: 3, days: 2 }])).toBeNull();
  });
});
