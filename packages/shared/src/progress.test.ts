import { describe, expect, it } from "vitest";
import { weeksReached } from "./progress";

describe("weeksReached", () => {
  it("counts weeks that reached the goal", () => {
    const weeks = [1, 3, 0, 4].map((days, i) => ({ week_start: `2026-11-0${i + 1}`, days }));
    expect(weeksReached({ weeks, weekly_goal: 3 })).toBe(2);
    expect(weeksReached({ weeks, weekly_goal: null })).toBe(0);
  });
});
