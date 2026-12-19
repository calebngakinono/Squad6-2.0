import { describe, expect, it } from "vitest";
import { repeatPlan, summarize, type LoggedRow } from "./history";

const row = (session: string, exercise: string, at: string, reps: number | null, weight: number | null, duration: number | null = null): LoggedRow => ({
  session_id: session,
  exercise,
  reps,
  duration_s: duration,
  weight_kg: weight,
  effective_at: `2026-11-${at}Z`,
});

const rows = [
  row("old", "Bench press", "20T10:00:00", 10, 55),
  row("new", "Bench press", "27T10:00:00", 8, 60),
  row("new", "bench press", "27T10:03:00", 7, 60),
  row("new", "Plank", "27T10:10:00", null, null, 45),
  row("old", "Squat", "20T10:10:00", 5, 100),
];

describe("summarize", () => {
  it("keeps the most recent workout's sets per exercise, in order", () => {
    const { history } = summarize(rows);
    expect(history.get("bench press")!.sets.map((s) => [s.reps, s.weightKg])).toEqual([[8, 60], [7, 60]]);
    expect(history.get("squat")!.sets[0].weightKg).toBe(100);
    expect(history.get("plank")!.sets[0].seconds).toBe(45);
  });

  it("also keeps the time before, so one bad day can be told from two in a row", () => {
    const { history } = summarize(rows);
    expect(history.get("bench press")!.before?.sets.map((s) => [s.reps, s.weightKg])).toEqual([[10, 55]]);
    expect(history.get("squat")!.before).toBeUndefined();
  });

  it("lists past workouts newest first, exercises in the order done", () => {
    const { workouts } = summarize(rows);
    expect(workouts.map((w) => w.sessionId)).toEqual(["new", "old"]);
    expect(workouts[0].exercises.map((e) => e.name)).toEqual(["Bench press", "Plank"]);
  });
});

describe("repeatPlan", () => {
  it("repeats exactly what was done, nothing marked done", () => {
    let n = 0;
    const plan = repeatPlan(summarize(rows).workouts[0], { level: "intermediate", unit: "kg", history: new Map(), newId: () => `i${n++}` });
    expect(plan.items.map((i) => [i.name, i.measure, i.sets.length])).toEqual([["Bench press", "reps", 2], ["Plank", "time", 1]]);
    expect(plan.items[0].exerciseId).toBe("bench_press");
    expect(plan.items[0].sets.map((s) => [s.reps, s.weightKg, s.doneId])).toEqual([[8, 60, null], [7, 60, null]]);
    expect(plan.items[1].sets[0].seconds).toBe(45);
  });
});
