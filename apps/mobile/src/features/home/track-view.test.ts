import type { WeekGoalRow } from "@squad-six/shared";
import { describe, expect, it } from "vitest";
import { lanes, seasonWeek } from "./track-view";

const row = (id: string, days: number, goal: number | null, me = false, name = id): WeekGoalRow => ({
  user_id: id,
  display_name: name,
  is_me: me,
  weekly_goal: goal,
  days_this_week: days,
  week_start: "2026-12-07",
});

describe("seasonWeek", () => {
  it("counts weeks from the first day of the competition season (13 a season)", () => {
    expect(seasonWeek("2026-12-01")).toBe(1);
    expect(seasonWeek("2026-12-08")).toBe(2);
    expect(seasonWeek("2027-01-01")).toBe(5); // Winter crosses New Year without restarting
    expect(seasonWeek("2027-02-28")).toBe(13);
    expect(seasonWeek("2027-03-01")).toBe(1); // Spring starts again at week 1
    expect(seasonWeek("2027-11-30")).toBe(13);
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
