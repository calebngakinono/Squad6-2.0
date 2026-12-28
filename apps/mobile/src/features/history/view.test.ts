import { describe, expect, it } from "vitest";
import { activityLabel, dayLabel, outcomeLabel, outcomeWord } from "./view";

const now = new Date(2026, 10, 17, 12, 0, 0);

describe("labels", () => {
  it("names activities and outcomes", () => {
    expect(activityLabel("cycle")).toBe("Ride");
    expect(activityLabel("unknown")).toBe("Workout");
    // Imported workouts show the platform's own name (2026-12-18).
    expect(activityLabel("other", "Basketball")).toBe("Basketball");
    expect(activityLabel("run", null)).toBe("Run");
    expect(activityLabel("cycle", "  ")).toBe("Ride");
    expect(outcomeLabel("accepted", 1214)).toBe("1,214 pts");
    expect(outcomeLabel("needs_review", 0)).toBe("In review");
    expect(outcomeLabel(null, 0)).toBe("Not scored");
  });

  it("says today and yesterday, then a short date", () => {
    expect(dayLabel("2026-11-17", now)).toBe("Today");
    expect(dayLabel("2026-11-16", now)).toBe("Yesterday");
    expect(dayLabel("2026-11-10", now)).toBe("Tue, Nov 10");
  });
});

describe("outcomeWord", () => {
  it("says what happened, never an endless Scoring…", () => {
    expect(outcomeWord("counted", 1215)).toBe("1,215 pts");
    expect(outcomeWord("unverified", 0)).toBe("Unverified");
    expect(outcomeWord("stuck", 0)).toBe("Not scored");
    expect(outcomeWord("not_scored", 0)).toBe("Not scored");
    expect(outcomeWord("scoring", 0)).toBe("Scoring…");
  });
});
