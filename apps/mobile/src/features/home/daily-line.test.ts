import { describe, expect, it } from "vitest";
import { DAILY_LINES, dailyLine } from "./daily-line";

describe("dailyLine", () => {
  it("keeps one line all day and moves to the next at midnight", () => {
    const morning = dailyLine(new Date(2026, 11, 10, 0, 1));
    expect(dailyLine(new Date(2026, 11, 10, 23, 59))).toBe(morning);
    const tomorrow = dailyLine(new Date(2026, 11, 11, 0, 1));
    expect(tomorrow).not.toBe(morning);
    expect(DAILY_LINES.indexOf(tomorrow as (typeof DAILY_LINES)[number])).toBe((DAILY_LINES.indexOf(morning as (typeof DAILY_LINES)[number]) + 1) % DAILY_LINES.length);
  });

  it("has no repeats and every line is short enough for two lines on an iPhone SE", () => {
    expect(new Set(DAILY_LINES).size).toBe(DAILY_LINES.length);
    for (const line of DAILY_LINES) expect(line.length).toBeLessThanOrEqual(36);
  });
});
