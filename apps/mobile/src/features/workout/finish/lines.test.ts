import type { MyWorkout } from "@squad-six/shared";
import { describe, expect, it } from "vitest";
import { dayAdded, squadTodayLine } from "./lines";

const workout = (id: string, local_date: string, state = "submitted") => ({ id, local_date, state }) as MyWorkout;

describe("squadTodayLine", () => {
  it("says who is the first, how many there are, and when it is everyone", () => {
    expect(squadTodayLine(1, 6)).toBe("You're the first to train today.");
    expect(squadTodayLine(3, 6)).toBe("3 of 6 trained today.");
    expect(squadTodayLine(6, 6)).toBe("All 6 of you trained today.");
    expect(squadTodayLine(2, 2)).toBe("Both of you trained today.");
  });

  it("has nothing to compare in a squad of one", () => {
    expect(squadTodayLine(1, 1)).toBeNull();
  });
});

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
