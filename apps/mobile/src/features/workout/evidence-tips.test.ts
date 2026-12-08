import { describe, expect, it } from "vitest";
import { ASKS_PLACE, evidenceTips, placeHint, pointsHint, tooShortTip } from "./evidence-tips";

describe("pointsHint", () => {
  it("says before the start what lets each activity earn points", () => {
    expect(pointsHint("run", false)).toBe("GPS records your distance");
    expect(pointsHint("strength", false)).toBe("Log 6 sets to earn points");
    expect(pointsHint("hiit", false)).toBe("Keep your phone on you to earn points");
  });

  it("is upfront that swims and yoga need Apple Health", () => {
    expect(pointsHint("yoga", false)).toBe("Earns points only with Apple Health");
    expect(pointsHint("swim", true)).toBe("Earns points from a watch workout in Apple Health");
  });
});

describe("evidenceTips", () => {
  it("gives each activity a way to count without a watch where one exists", () => {
    expect(evidenceTips("strength", null, true)[0]).toMatch(/6 sets/);
    expect(evidenceTips("hiit", null, true)[0]).toMatch(/pocket or armband/);
    expect(evidenceTips("run", "indoors", true)[0]).toMatch(/treadmill/);
    expect(evidenceTips("run", "outdoors", true)[0]).toMatch(/Location/);
  });

  it("points yoga, swimming and indoor rides at any app or device that saves to Apple Health", () => {
    for (const [activity, place] of [["yoga", null], ["swim", null], ["cycle", "indoors"]] as const) {
      expect(evidenceTips(activity, place, true)[0]).toMatch(/Apple Health/);
    }
  });

  it("adds Connect Apple Health only when it isn't connected", () => {
    expect(evidenceTips("yoga", null, false)).toHaveLength(2);
    expect(evidenceTips("yoga", null, true)).toHaveLength(1);
  });

  it("asks indoors or outdoors only where it changes the tip", () => {
    expect([...ASKS_PLACE].sort()).toEqual(["cycle", "hike", "run", "walk"]);
  });
});

describe("tooShortTip", () => {
  it("uses the minimum from the server's reason", () => {
    expect(tooShortTip("Active time was under the 20-minute minimum.")).toBe(
      "Workouts earn points from 20 minutes of active time. Pausing stops the clock.",
    );
  });

  it("has nothing to add for other reasons", () => {
    expect(tooShortTip("Third or later workout of the day: saved, but only the first two earn points.")).toBeNull();
    expect(tooShortTip(null)).toBeNull();
  });
});

describe("placeHint", () => {
  it("says what earns points indoors before the timer starts", () => {
    expect(placeHint("run", false, false)).toBe(pointsHint("run", false));
    expect(placeHint("run", true, false)).toMatch(/steps/);
    expect(placeHint("cycle", true, false)).toMatch(/only with Apple Health/);
    expect(placeHint("cycle", true, true)).toMatch(/Apple Health/);
  });
});
