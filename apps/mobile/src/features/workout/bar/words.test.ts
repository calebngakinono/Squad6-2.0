import { describe, expect, it } from "vitest";
import { nextLine } from "@/features/strength/lines";
import { momentOf, type Moment } from "@/features/strength/live/moment";
import type { Plan, PlanItem } from "@/features/strength/plan";
import { barWords } from "./words";

const item = (name: string, sets: number, done: number): PlanItem => ({
  id: name, exerciseId: null, name, measure: "reps", loaded: true, target: [8, 12], restS: 90, last: null, progressed: false,
  sets: Array.from({ length: sets }, (_, k) => ({ id: `${name}${k}`, reps: 8, seconds: null, weightKg: 40, doneId: k < done ? `d${k}` : null })),
});
const plan = (...items: PlanItem[]): Plan => ({ title: "Full body C", focus: null, items });
const half = plan(item("Bench press", 4, 2), item("Lat pulldown", 3, 0));

describe("what a live workout is about", () => {
  const next = { item: half.items[0], index: 2 };
  it("is the set to do, unless a rest, a timed set or a pause comes first", () => {
    expect(momentOf({ running: true, plan: half, next, rest: null })).toBeNull();
    expect(momentOf({ running: true, plan: half, next, rest: "running" })).toBe("rest");
    expect(momentOf({ running: true, plan: half, next, rest: "over" })).toBe("go");
    expect(momentOf({ running: true, plan: half, next, rest: "running", holding: true })).toBe("hold");
    expect(momentOf({ running: false, plan: half, next, rest: "running" })).toBe("paused");
  });

  it("is that everything is done, or that there is nothing to do yet", () => {
    expect(momentOf({ running: true, plan: plan(item("Bench press", 4, 4)), next: null, rest: "running" })).toBe("done");
    expect(momentOf({ running: true, plan: plan(), next: null, rest: null })).toBe("empty");
  });

  it("says what comes next, for the notification and the screen reader", () => {
    expect(nextLine(next)).toBe("Next: Bench press, set 3 of 4");
  });
});

describe("the bar above the tabs", () => {
  const says = (moment: Moment | null, p: Plan | null = half, current?: string) => barWords({ moment, plan: p, current, name: "Full body C" });

  it("keeps the exercise in its first line through a set, its rest and the end of that", () => {
    expect(says(null)).toEqual({ title: "Bench press", detail: "Set 3 of 4" });
    expect(says("rest")).toEqual({ title: "Bench press", detail: "Rest, then set 3 of 4" });
    expect(says("go")).toEqual({ title: "Bench press", detail: "Set 3 of 4" });
  });

  it("follows the person to another exercise", () => {
    expect(says("rest", half, "Lat pulldown")).toEqual({ title: "Lat pulldown", detail: "Rest, then set 1 of 3" });
  });

  it("says that a workout is paused, wherever it is", () => {
    expect(says("paused")).toEqual({ title: "Bench press", detail: "Paused" });
    expect(says("paused", plan(item("Bench press", 4, 4)))).toEqual({ title: "All 4 sets done", detail: "Paused" });
    expect(says("paused", plan())).toEqual({ title: "Full body C", detail: "Paused" });
  });

  it("points to the finish when all is done, and to the first exercise when there is none", () => {
    expect(says("done", plan(item("Bench press", 4, 4), item("Plank", 1, 1)))).toEqual({ title: "All 5 sets done", detail: "Finish when you're ready" });
    expect(says("empty", plan())).toEqual({ title: "Full body C", detail: "No exercises yet" });
  });

  it("names a workout that has no sets, from an older version of the app", () => {
    expect(barWords({ moment: null, plan: null, name: "Running" })).toEqual({ title: "Running", detail: "In progress" });
    expect(barWords({ moment: "paused", plan: null, name: "Running" })).toEqual({ title: "Running", detail: "Paused" });
  });
});
