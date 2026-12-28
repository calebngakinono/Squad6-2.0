import { describe, expect, it } from "vitest";
import { finishedName, readAllRows, repeatPlan, summarize, trainedName, type LoggedRow } from "./history";
import { EMPTY_PLAN } from "./session";

const row = (session: string, exercise: string, at: string, reps: number | null, weight: number | null, duration: number | null = null): LoggedRow => ({
  id: `${session}/${exercise}/${at}`,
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

describe("readAllRows", () => {
  // Nine sets, newest first. The middle three were sent in together and share a time.
  const lifts = [9, 8, 7, 5, 5, 5, 3, 2, 1].map((d, i) => ({ ...row(`s${d}`, "Squat", `0${d}T10:00:00`, 5, 100), id: `${9 - i}` }));
  /** A server that holds these sets and hands out so many at once. */
  const server = (all: LoggedRow[], page: number) => {
    let reads = 0;
    const read = async (from?: string) => {
      reads++;
      return all.filter((r) => from === undefined || r.effective_at <= from).slice(0, page);
    };
    return { read, count: () => reads };
  };

  it("asks once when that is all there is, and drops what the server no longer has", async () => {
    const { read, count } = server(lifts.slice(0, 3), 4);
    expect(await readAllRows(read, 4, lifts)).toEqual(lifts.slice(0, 3));
    expect(count()).toBe(1);
  });

  it("reads on to the very first set, once each", async () => {
    const { read } = server(lifts, 4);
    const partly: number[] = [];
    expect(await readAllRows(read, 4, null, (rows) => partly.push(rows.length))).toEqual(lifts);
    // The latest are there right away.
    expect(partly).toEqual([4]);
  });

  it("puts what the phone already has behind the latest", async () => {
    const { read, count } = server(lifts, 4);
    expect(await readAllRows(read, 4, lifts.slice(2))).toEqual(lifts);
    expect(count()).toBe(1);
  });

  it("does not bridge a gap: with too much new it reads everything again", async () => {
    const { read, count } = server(lifts, 4);
    expect(await readAllRows(read, 4, lifts.slice(6))).toEqual(lifts);
    expect(count()).toBeGreaterThan(1);
  });

  it("stops when a page brings nothing new", async () => {
    const same = Array.from({ length: 6 }, (_, i) => ({ ...lifts[0], id: `${i}` }));
    const { read, count } = server(same, 4);
    expect(await readAllRows(read, 4, null)).toHaveLength(4);
    expect(count()).toBe(2);
  });
});

describe("trainedName", () => {
  const did = (...names: string[]) => ({ exercises: names.map((name) => ({ name, sets: [8, 8, 8].map((reps) => ({ reps, seconds: null, weightKg: 40 })) })) });

  it("says what a day trained, in the program's own words", () => {
    expect(trainedName(did("Back squat", "Bench press", "Barbell row", "Plank"))).toBe("Full body");
    expect(trainedName(did("Bench press", "Overhead press", "Barbell row"))).toBe("Upper body");
    expect(trainedName(did("Back squat", "Romanian deadlift", "Leg curl", "Plank"))).toBe("Legs");
    expect(trainedName(did("Bench press", "Overhead press", "Lateral raise"))).toBe("Push");
    expect(trainedName(did("Lat pulldown", "Barbell row", "Dumbbell curl"))).toBe("Pull");
    expect(trainedName(did("Plank", "Cable crunch"))).toBe("Core");
  });

  it("names a workout of one exercise after it", () => {
    expect(trainedName(did("Sled push"))).toBe("Sled push");
  });

  it("says nothing about exercises it doesn't know", () => {
    expect(trainedName(did("Sled push", "Tyre flip", "Dumbbell curl"))).toBeNull();
    expect(trainedName(did())).toBeNull();
  });
});

describe("finishedName", () => {
  const item = (name: string) => ({ name, sets: [{ reps: 8, seconds: null, weightKg: 40 }] });

  it("keeps the name of the plan", () => {
    expect(finishedName({ title: "Full body A", items: [item("Bench press")] })).toBe("Full body A");
  });

  it("goes by what was trained when there was no plan", () => {
    expect(finishedName({ title: EMPTY_PLAN.title, items: [item("Bench press"), item("Overhead press")] })).toBe("Push");
    expect(finishedName({ title: EMPTY_PLAN.title, items: [item("Sled push"), item("Tyre flip")] })).toBe("Gym workout");
    expect(finishedName(EMPTY_PLAN)).toBe("Gym workout");
  });
});

describe("repeatPlan", () => {
  it("is called what the workout was", () => {
    const plan = repeatPlan(summarize(rows).workouts[0], { level: "intermediate", unit: "kg", history: new Map(), newId: () => "i" });
    expect(plan.title).toBe("Push");
  });

  it("repeats exactly what was done, nothing marked done", () => {
    let n = 0;
    const plan = repeatPlan(summarize(rows).workouts[0], { level: "intermediate", unit: "kg", history: new Map(), newId: () => `i${n++}` });
    expect(plan.items.map((i) => [i.name, i.measure, i.sets.length])).toEqual([["Bench press", "reps", 2], ["Plank", "time", 1]]);
    expect(plan.items[0].exerciseId).toBe("bench_press");
    expect(plan.items[0].sets.map((s) => [s.reps, s.weightKg, s.doneId])).toEqual([[8, 60, null], [7, 60, null]]);
    expect(plan.items[1].sets[0].seconds).toBe(45);
  });
});
