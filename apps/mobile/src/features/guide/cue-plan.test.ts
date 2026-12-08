import { describe, expect, it } from "vitest";
import { cueFor, upcomingCues } from "./cue-plan";
import type { GuideStep } from "./model";
import { fromTemplate, templateById } from "./templates";

let n = 0;
const newId = () => `c${n++}`;
const st = (label: string, target: GuideStep["target"]): GuideStep => ({ id: newId(), kind: "work", label, target });
const start = [{ index: 0, sec: 0, m: 0 }];

describe("lock-screen cues", () => {
  it("schedules each time-step change ahead, from where the workout is now", () => {
    const steps = [st("Warm up", { kind: "time", seconds: 600 }), st("Hard", { kind: "time", seconds: 120 }), st("Easy", { kind: "time", seconds: 60 })];
    const cues = upcomingCues(steps, start, 100, null, false);
    expect(cues.map((c) => [c.inSec, c.title])).toEqual([
      [500, "Hard"],
      [620, "Easy"],
      [680, "Plan complete"],
    ]);
    expect(cues[0].body).toBe("2 min · Then: Easy");
  });

  it("stops at a distance step (its end isn't known ahead; GPS cues it live)", () => {
    const steps = [st("Warm up", { kind: "time", seconds: 600 }), st("Run fast", { kind: "distance", meters: 400 }), st("Jog", { kind: "time", seconds: 90 })];
    expect(upcomingCues(steps, start, 0, 0, false).map((c) => c.title)).toEqual(["Run fast"]);
    // On a distance step itself, nothing can be scheduled.
    expect(upcomingCues(steps, [...start, { index: 1, sec: 600, m: 0 }], 610, 50, false)).toEqual([]);
  });

  it("says what to do on an open step", () => {
    expect(cueFor([st("Stretch", { kind: "open" })], 0, false).body).toBe("Tap Next when you're ready · Last step");
  });

  it("stays within the phone's limit on a long circuit", () => {
    const tabata = fromTemplate(templateById("hiit_tabata")!, "hiit", newId, { rounds: 12 }, ["A", "B", "C", "D"]);
    expect(upcomingCues(tabata.steps, start, 0, null, false).length).toBeLessThanOrEqual(50);
  });
});
