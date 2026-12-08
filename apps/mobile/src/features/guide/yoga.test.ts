import { describe, expect, it } from "vitest";
import { totals } from "./model";
import { HIIT_MOVES } from "./moves";
import { buildFlow, cueFor, YOGA_FOCUS, YOGA_LENGTHS, YOGA_LEVELS } from "./yoga";

let n = 0;
const newId = () => `s${++n}`;

describe("build a flow", () => {
  it("lands close to the length asked for, for every choice", () => {
    for (const f of YOGA_FOCUS)
      for (const m of YOGA_LENGTHS)
        for (const l of YOGA_LEVELS) {
          const plan = buildFlow(f.value, m, l.value, newId);
          const sec = totals(plan.steps).seconds;
          expect(Math.abs(sec - m * 60), `${f.value} ${m} ${l.value}: ${sec}s`).toBeLessThanOrEqual(m * 60 * 0.2);
          expect(plan.steps.length).toBeGreaterThanOrEqual(5);
        }
  });

  it("warms up first and ends lying down to rest", () => {
    const plan = buildFlow("full", 20, "gentle", newId);
    expect(plan.steps[0].label).toBe("Child's pose");
    expect(plan.steps[plan.steps.length - 1].label).toBe("Corpse pose (rest)");
    expect(plan.activity).toBe("yoga");
  });

  it("keeps gentle flows gentle and each focus on its theme", () => {
    const gentle = buildFlow("full", 30, "gentle", newId).steps.map((s) => s.label);
    expect(gentle).not.toContain("Plank");
    expect(gentle).not.toContain("Chair pose");
    const hips = buildFlow("hips", 30, "gentle", newId).steps.map((s) => s.label);
    expect(hips).toContain("Pigeon (each side)");
  });

  it("gives two-sided poses twice the time", () => {
    const plan = buildFlow("hips", 20, "gentle", newId);
    const main = plan.steps.slice(0, -1);
    const one = main.find((s) => !s.label.includes("each side"))!;
    const two = main.find((s) => s.label.includes("each side"))!;
    expect(two.target).toEqual({ kind: "time", seconds: (one.target as { seconds: number }).seconds * 2 });
  });
});

describe("cues", () => {
  it("finds the cue for poses and moves however the step is labelled", () => {
    expect(cueFor("Pigeon (each side)")).toMatch(/shin/);
    expect(cueFor("Corpse pose (rest)")).toMatch(/breathe/i);
    expect(cueFor("Burpees (round 2)")).toMatch(/jump/);
    expect(cueFor("Squat jumps 3 of 8")).toMatch(/land softly/);
    expect(cueFor("Rest")).toBeNull();
  });

  it("has a cue for every circuit move", () => {
    for (const m of HIIT_MOVES) expect(cueFor(m), m).not.toBeNull();
  });
});
