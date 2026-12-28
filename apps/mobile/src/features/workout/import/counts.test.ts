import { describe, expect, it } from "vitest";
import { whatCounts } from "./counts";

const rules = { min_active_min: { hiit: 15, default: 20 }, categories: { heart_rate: { min_coverage: 0.7 } } };
const run = { heart: { coverage: 0.95, avg: 141.4 }, hidden: false, rules, activity: "run" as const, seconds: 47 * 60, lastWeek: false };

describe("whatCounts", () => {
  it("says that points can come, and from what", () => {
    expect(whatCounts(run)).toBe("It counts for your week and can earn points. Your heart rate averaged 141 bpm.");
  });

  it("says why they can't", () => {
    expect(whatCounts({ ...run, heart: null })).toBe("It counts for your week, but can't earn points: no heart rate came with it.");
    expect(whatCounts({ ...run, heart: { coverage: 0.4, avg: 141 } })).toBe("It counts for your week, but can't earn points: your heart rate was recorded for only part of it.");
  });

  it("takes the shortest workout that counts from the rules, for the activity it is", () => {
    const short = { ...run, seconds: 17 * 60 };
    expect(whatCounts(short)).toBe("It counts for your week. Workouts earn points from 20 minutes.");
    expect(whatCounts({ ...short, activity: "hiit" })).toMatch(/can earn points/);
  });

  it("promises nothing before points began, or while it isn't known", () => {
    for (const none of [null, undefined]) expect(whatCounts({ ...run, rules: none })).toBe("It counts for your week.");
  });

  it("leaves the reason to the notice when a watch's heart rate can't be read", () => {
    expect(whatCounts({ ...run, heart: null, hidden: true })).toBe("It counts for your week, but can't earn points yet.");
  });

  it("names last week for a workout from before Monday", () => {
    expect(whatCounts({ ...run, lastWeek: true })).toMatch(/^It counts for last week and can earn points/);
  });
});
