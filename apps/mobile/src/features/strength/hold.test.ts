import { describe, expect, it } from "vitest";
import { COUNT_IN_S, holdPhase, holdShare, secondsHeld, secondsToGo, startHold } from "./hold";

describe("a timed set", () => {
  const t0 = 1_000_000;
  const hold = startHold("set", 45, undefined, t0);
  const go = t0 + COUNT_IN_S * 1000;

  it("counts someone in first", () => {
    expect(holdPhase(hold, t0)).toBe("ready");
    expect(secondsToGo(hold, t0)).toBe(COUNT_IN_S);
    expect(secondsToGo(hold, go - 100)).toBe(1);
    expect(secondsHeld(hold, go - 100)).toBe(0);
    expect(holdPhase(hold, go)).toBe("holding");
  });

  it("starts at once for someone who is in position already", () => {
    const early = startHold("set", 45, 0, t0);
    expect(holdPhase(early, t0)).toBe("holding");
    expect(secondsHeld(early, t0 + 12_900)).toBe(12);
  });

  it("logs whole seconds, never more than were held", () => {
    expect(secondsHeld(hold, go + 44_999)).toBe(44);
    expect(secondsHeld(hold, go + 45_000)).toBe(45);
  });

  it("goes on after what it aimed for, until it is stopped", () => {
    expect(holdPhase(hold, go + 44_999)).toBe("holding");
    expect(holdPhase(hold, go + 45_000)).toBe("reached");
    expect(secondsHeld(hold, go + 61_000)).toBe(61);
    expect(holdShare(hold, go + 22_500)).toBeCloseTo(0.5);
    expect(holdShare(hold, go + 61_000)).toBe(1);
  });

  it("just runs without anything to aim for", () => {
    const free = startHold("set", null, undefined, t0);
    expect(holdPhase(free, go + 500_000)).toBe("holding");
    expect(holdShare(free, go + 30_000)).toBeCloseTo(0.5);
    expect(holdShare(free, t0)).toBe(0);
  });

  it("is nothing without one", () => {
    expect(holdPhase(null, t0)).toBeNull();
  });
});
