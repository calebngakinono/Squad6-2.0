import type { MyWorkout, WeekGoalRow } from "@squad-six/shared";
import { describe, expect, it } from "vitest";
import { dayAdded, weekOf } from "./lines";

const workout = (id: string, local_date: string, state = "submitted") => ({ id, local_date, state }) as MyWorkout;

describe("dayAdded", () => {
  it("is the day of a workout that is the first one kept that day", () => {
    expect(dayAdded([workout("a", "2026-12-25"), workout("b", "2026-12-24")], "a")).toBe("2026-12-25");
    expect(dayAdded([workout("a", "2026-12-25"), workout("b", "2026-12-25", "rejected")], "a")).toBe("2026-12-25");
  });

  it("is nothing when the day counted already, or this workout doesn't", () => {
    expect(dayAdded([workout("a", "2026-12-25"), workout("b", "2026-12-25", "accepted")], "a")).toBeNull();
    expect(dayAdded([workout("a", "2026-12-25", "expired")], "a")).toBeNull();
    expect(dayAdded([workout("b", "2026-12-24")], "a")).toBeNull();
  });
});

describe("weekOf", () => {
  const me = { is_me: true, weekly_goal: 3, days_this_week: 1, week_start: "2026-12-21" } as WeekGoalRow;
  const history = [workout("a", "2026-12-20"), workout("b", "2026-12-20"), workout("c", "2026-12-16"), workout("d", "2026-12-15", "rejected"), workout("e", "2026-12-13"), workout("f", "2026-12-22")];

  it("is this week as the server counts it", () => {
    expect(weekOf(me, history, "2026-12-22")).toBe(me);
    expect(weekOf(me, null, "2026-12-21")).toBe(me);
  });

  it("is last week, counted from its days, for a workout from before Monday", () => {
    expect(weekOf(me, history, "2026-12-20")).toEqual({ ...me, week_start: "2026-12-14", days_this_week: 2 });
  });

  it("is nothing when last week can't be read, or it was earlier than that", () => {
    expect(weekOf(me, null, "2026-12-20")).toBeNull();
    expect(weekOf(me, history, "2026-12-13")).toBeNull();
  });
});
