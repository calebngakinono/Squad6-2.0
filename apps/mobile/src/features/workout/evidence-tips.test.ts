import { describe, expect, it } from "vitest";
import { evidenceTips, tooShortTip } from "./evidence-tips";

describe("evidenceTips", () => {
  it("asks for logged sets in the gym", () => {
    expect(evidenceTips({ activity: "strength", imported: false, healthConnected: true })).toEqual(["Log at least 6 sets as you go, ticking each one off."]);
  });

  it("gives a gym workout from another app both ways to count", () => {
    const [tip, ...more] = evidenceTips({ activity: "strength", imported: true, healthConnected: true });
    expect(tip).toMatch(/heart rate/);
    expect(tip).toMatch(/log your sets/);
    expect(more).toEqual([]);
  });

  it("asks for a watch everywhere else, and never for steps or GPS, which this app doesn't record", () => {
    for (const activity of ["run", "walk", "hike", "cycle", "swim", "hiit", "yoga", "indoor_cardio", "other"]) {
      const tips = evidenceTips({ activity, imported: true, healthConnected: true });
      expect(tips).toEqual(["Record it with a watch that measures your heart rate."]);
      expect(tips.join()).not.toMatch(/step|GPS|location|pocket/i);
    }
  });

  it("adds Connect Apple Health only when it isn't connected", () => {
    expect(evidenceTips({ activity: "strength", imported: false, healthConnected: false })).toHaveLength(2);
    expect(evidenceTips({ activity: "yoga", imported: false, healthConnected: false })[1]).toMatch(/Connect Apple Health/);
  });
});

describe("tooShortTip", () => {
  it("uses the minimum from the server's reason", () => {
    expect(tooShortTip("Active time was under the 20-minute minimum.")).toBe("Workouts earn points from 20 minutes of active time. Pausing stops the clock.");
  });

  it("doesn't speak of pausing when another app kept the time", () => {
    expect(tooShortTip("Active time was under the 20-minute minimum.", true)).toBe("Workouts earn points from 20 minutes of active time.");
  });

  it("has nothing to add for other reasons", () => {
    expect(tooShortTip("Third or later workout of the day: saved, but only the first two earn points.")).toBeNull();
    expect(tooShortTip(null)).toBeNull();
  });
});
