import { describe, expect, it } from "vitest";
import { formatParam, stepParam } from "@/features/guide/format";
import { goalParam, goalPlan, goalsFor, paceStatus, usesGps } from "./session-setup";

let n = 0;
const newId = () => `id${++n}`;

describe("quick start", () => {
  it("uses GPS outdoors only", () => {
    expect(usesGps("run", false)).toBe(true);
    expect(usesGps("run", true)).toBe(false);
    expect(usesGps("cycle", true)).toBe(false);
    expect(usesGps("hike", true)).toBe(true); // no indoor hike: the flag is ignored
    expect(usesGps("yoga", false)).toBe(false);
  });

  it("offers goals the phone can follow", () => {
    expect(goalsFor("run", false)).toEqual(["open", "distance", "time", "pace"]);
    expect(goalsFor("cycle", false)).toEqual(["open", "distance", "time"]);
    expect(goalsFor("run", true)).toEqual(["open", "time"]);
    expect(goalsFor("cycle", true)).toEqual(["open", "time"]);
    expect(goalsFor("yoga", false)).toEqual(["open"]);
  });

  it("turns a distance or time goal into one guided step, and nothing else into a plan", () => {
    expect(goalPlan("run", "distance", 5000, newId, "5 km run")?.steps[0].target).toEqual({ kind: "distance", meters: 5000 });
    expect(goalPlan("cycle", "time", 45, newId, "45 min ride")?.steps[0].target).toEqual({ kind: "time", seconds: 2700 });
    expect(goalPlan("run", "pace", 330, newId, "x")).toBeNull();
    expect(goalPlan("run", "open", 0, newId, "x")).toBeNull();
  });

  it("formats and steps a pace goal in the person's unit", () => {
    const { param } = goalParam("run", "pace");
    expect(formatParam(param, 330, false)).toBe("5:30 /km");
    expect(formatParam(param, 330, true)).toBe("8:51 /mi");
    expect(stepParam(param, 330, 1, false)).toBe(335);
    const up = stepParam(param, 330, 1, true);
    expect(formatParam(param, up, true)).toBe("8:55 /mi");
  });

  it("says how far ahead of the pace goal the average is, once there is enough to say", () => {
    expect(paceStatus(360, 100, 600)).toBeNull();
    expect(paceStatus(360, 2000, 700)).toEqual({ aheadS: 10 }); // 5:50 /km against 6:00
    expect(paceStatus(300, 2000, 700)).toEqual({ aheadS: -50 });
  });
});
