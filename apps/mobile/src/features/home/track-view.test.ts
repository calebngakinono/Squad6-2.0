import type { WeekGoalRow } from "@squad-six/shared";
import { describe, expect, it } from "vitest";
import { headline, lanes, seasonWeek } from "./track-view";

const row = (id: string, days: number, goal: number | null, me = false, name = id): WeekGoalRow => ({
  user_id: id,
  display_name: name,
  is_me: me,
  weekly_goal: goal,
  days_this_week: days,
  week_start: "2026-12-07",
});

describe("seasonWeek", () => {
  it("counts seven-day weeks from January 1 and keeps late December in week 52", () => {
    expect(seasonWeek(new Date(2026, 0, 1))).toBe(1);
    expect(seasonWeek(new Date(2026, 0, 8))).toBe(2);
    expect(seasonWeek(new Date(2026, 11, 9))).toBe(49);
    expect(seasonWeek(new Date(2026, 11, 31))).toBe(52);
  });
});

describe("headline", () => {
  it("reads my week in a few words, never as a warning", () => {
    expect(headline(49, { days: 3, goal: 4 })).toEqual(["Week 49.", "Three down."]);
    expect(headline(49, { days: 0, goal: 4 })).toEqual(["Week 49.", "Your move."]);
    expect(headline(49, { days: 4, goal: 4 })).toEqual(["Week 49.", "Goal done."]);
    expect(headline(49, { days: 2, goal: null })).toEqual(["Week 49.", "Two down."]);
    expect(headline(49, null)).toEqual(["Week 49.", "Let's go."]);
  });
});

describe("lanes", () => {
  it("puts me in lane 1, teammates by days, then open lanes for the seats left", () => {
    const out = lanes([row("b", 2, 3), row("me", 3, 4, true, "Caleb Ng"), row("c", 4, 4)], 2);
    expect(out.map((l) => (l.kind === "athlete" ? l.name : "open"))).toEqual(["You", "c", "b", "open", "open"]);
    expect(out[0]).toMatchObject({ number: 1, segments: 4, label: "3 of 4", isMe: true });
    expect(out[3]).toMatchObject({ kind: "open", number: 4 });
  });

  it("gives a lane with no goal one segment per day of the week", () => {
    const [me] = lanes([row("me", 2, null, true)], 0);
    expect(me).toMatchObject({ segments: 7, label: "2 days" });
  });

  it("never draws more than six lanes", () => {
    expect(lanes([row("me", 1, 3, true)], 9)).toHaveLength(6);
  });
});
