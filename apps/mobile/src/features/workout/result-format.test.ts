import { describe, expect, it } from "vitest";
import { formatDistance, until } from "./result-format";

describe("formatDistance", () => {
  it("shows kilometres or miles", () => {
    expect(formatDistance(5000, false)).toBe("5.00 km");
    expect(formatDistance(1609.344, true)).toBe("1.00 mi");
  });
});

describe("until", () => {
  it("names the day the evidence window closes", () => {
    const now = new Date(2026, 11, 23, 12, 0);
    expect(until(new Date(2026, 11, 23, 19, 30), now)).toMatch(/^until 7:30/);
    expect(until(new Date(2026, 11, 24, 19, 30), now)).toMatch(/^until tomorrow at 7:30/);
    expect(until(new Date(2026, 11, 29, 19, 30), now)).toMatch(/^until Tuesday at 7:30/);
    expect(until(new Date(2026, 11, 30, 11, 30), now)).toMatch(/^until next Wednesday at 11:30/);
  });
});
