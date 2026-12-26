import { describe, expect, it } from "vitest";
import { adjustRest, formatRest, REST_MAX_S, REST_OVER_S, restLeft, restPhase, restShare, spokenRest, startRest } from "./rest";

describe("rest timer", () => {
  const t0 = 1_000_000;

  it("counts down from the exercise's rest and rounds up until the very end", () => {
    const r = startRest("bench", 90, t0);
    expect(restLeft(r, t0)).toBe(90);
    expect(restLeft(r, t0 + 89_100)).toBe(1);
    expect(restLeft(r, t0 + 90_000)).toBe(0);
    expect(restLeft(r, t0 + 200_000)).toBe(0);
  });

  it("is right after the app was closed: it runs on start and end times", () => {
    const r = startRest("bench", 60, t0);
    expect(restLeft(r, t0 + 45_000)).toBe(15);
    expect(restShare(r, t0 + 30_000)).toBeCloseTo(0.5);
  });

  it("adds and takes away time without ending in the past or running past the maximum", () => {
    const r = startRest("bench", 60, t0);
    expect(restLeft(adjustRest(r, 15, t0), t0)).toBe(75);
    expect(restLeft(adjustRest(r, -15, t0), t0)).toBe(45);
    expect(restLeft(adjustRest(r, -120, t0 + 10_000), t0 + 10_000)).toBe(0);
    expect(restLeft(adjustRest(startRest("x", REST_MAX_S, t0), 60, t0), t0)).toBe(REST_MAX_S);
  });

  it("clamps silly suggestions", () => {
    expect(restLeft(startRest("x", -5, t0), t0)).toBe(0);
    expect(restLeft(startRest("x", 99_999, t0), t0)).toBe(REST_MAX_S);
    expect(restShare(startRest("x", 0, t0), t0)).toBe(1);
  });

  it("says how long as a voice does", () => {
    expect(spokenRest(90)).toBe("Rest, 1 minute 30 seconds left");
    expect(spokenRest(121)).toBe("Rest, 2 minutes 1 second left");
    expect(spokenRest(120)).toBe("Rest, 2 minutes left");
    expect(spokenRest(45)).toBe("Rest, 45 seconds left");
    expect(spokenRest(0)).toBe("Rest, 0 seconds left");
  });

  it("says that it is up for a moment, and then no more", () => {
    const r = startRest("bench", 60, t0);
    expect(restPhase(null, t0)).toBeNull();
    expect(restPhase(r, t0 + 59_900)).toBe("running");
    expect(restPhase(r, t0 + 60_000)).toBe("over");
    expect(restPhase(r, t0 + 60_000 + REST_OVER_S * 1000 - 1)).toBe("over");
    expect(restPhase(r, t0 + 60_000 + REST_OVER_S * 1000)).toBeNull();
  });

  it("formats as minutes and seconds", () => {
    expect(formatRest(90)).toBe("1:30");
    expect(formatRest(5)).toBe("0:05");
    expect(formatRest(0)).toBe("0:00");
  });
});
