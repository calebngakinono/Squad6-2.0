import { describe, expect, it } from "vitest";
import { formatParam, formatTarget, planSummary, stepParam } from "./format";
import { fromTemplate, templateById } from "./templates";

let n = 0;
const newId = () => `f${n++}`;

describe("formatting plans", () => {
  it("says targets the way people say them", () => {
    expect(formatTarget({ kind: "time", seconds: 90 }, false)).toBe("1:30");
    expect(formatTarget({ kind: "time", seconds: 600 }, false)).toBe("10 min");
    expect(formatTarget({ kind: "time", seconds: 45 }, false)).toBe("45 s");
    expect(formatTarget({ kind: "distance", meters: 400 }, true)).toBe("400 m");
    expect(formatTarget({ kind: "distance", meters: 8000 }, false)).toBe("8 km");
    expect(formatTarget({ kind: "distance", meters: 8000 }, true)).toBe("5 mi");
  });

  it("summarises timed minutes and distance without guessing a pace", () => {
    expect(planSummary(fromTemplate(templateById("run_intervals")!, "run", newId), false)).toBe("28 min · 2.4 km · 13 steps");
  });

  it("steps settings within their range, by half miles for miles", () => {
    const t = templateById("run_long")!;
    const dist = t.params[0];
    expect(stepParam(dist, 8000, 1, false)).toBe(8500);
    expect(formatParam(dist, stepParam(dist, 8047, 1, true), true)).toBe("5.5 mi");
    const warm = templateById("run_tempo")!.params[0];
    expect(stepParam(warm, 0, -1, false)).toBe(0);
    expect(formatParam(warm, 0, false)).toBe("None");
  });
});
