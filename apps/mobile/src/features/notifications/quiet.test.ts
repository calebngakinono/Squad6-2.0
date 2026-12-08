import { describe, expect, it } from "vitest";
import { inQuietHours, localMinutes, minutesOf } from "./quiet";

describe("quiet hours", () => {
  const night = { start: "21:30", end: "07:30" };

  it("reads times", () => {
    expect(minutesOf("21:30:00")).toBe(21 * 60 + 30);
    expect(localMinutes(new Date("2026-12-01T05:15:00Z"), "America/Denver")).toBe(22 * 60 + 15);
  });

  it("runs past midnight in the person's own time zone", () => {
    expect(inQuietHours(night, new Date("2026-12-01T05:15:00Z"), "America/Denver")).toBe(true); // 22:15 Denver
    expect(inQuietHours(night, new Date("2026-12-01T13:00:00Z"), "America/Denver")).toBe(true); // 06:00
    expect(inQuietHours(night, new Date("2026-12-01T18:00:00Z"), "America/Denver")).toBe(false); // 11:00
  });

  it("works within a day, and is off when start equals end", () => {
    expect(inQuietHours({ start: "13:00", end: "14:00" }, new Date("2026-12-01T13:30:00Z"), "UTC")).toBe(true);
    expect(inQuietHours({ start: "00:00", end: "00:00" }, new Date("2026-12-01T03:00:00Z"), "UTC")).toBe(false);
  });
});
