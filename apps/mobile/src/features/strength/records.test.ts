import { describe, expect, it } from "vitest";
import type { PastWorkout } from "./history";
import type { PlanItem } from "./plan";
import { bestsFrom, e1rm, gainLine, latelyDone, personalBests, plot, progressSeries, recordKind, recordsBySession, sessionRecords, sessionsOf, topSet } from "./records";

const w = (sessionId: string, at: number, exercises: PastWorkout["exercises"]): PastWorkout => ({ sessionId, at, exercises });
const set = (reps: number | null, weightKg: number | null, seconds: number | null = null) => ({ reps, weightKg, seconds });

describe("personal bests", () => {
  const history = [
    w("b", 2000, [{ name: "Bench press", sets: [set(8, 60), set(6, 65)] }, { name: "Plank", sets: [set(null, null, 45)] }]),
    w("a", 1000, [{ name: "bench press", sets: [set(5, 70)] }, { name: "Push-up", sets: [set(20, null)] }]),
  ];

  it("estimates a one-rep max only where it is reasonable", () => {
    expect(e1rm(100, 1)).toBe(100);
    expect(e1rm(60, 10)).toBeCloseTo(80);
    expect(e1rm(60, 15)).toBeNull();
    expect(e1rm(null, 5)).toBeNull();
  });

  it("collects the best sets per exercise across workouts, ignoring case", () => {
    const b = bestsFrom(history).get("bench press")!;
    expect(b.weightKg).toBe(70);
    expect(b.e1rmKg).toBeCloseTo(81.67, 1);
    expect(b.sessions).toBe(2);
    expect(b.at).toBe(2000);
    expect(bestsFrom(history).get("plank")!.seconds).toBe(45);
    expect(bestsFrom(history).get("push-up")!.reps).toBe(20);
  });

  it("leaves out the workout open now, so today's sets are compared with before", () => {
    expect(bestsFrom(history, "a").get("bench press")!.weightKg).toBe(65);
    expect(bestsFrom(history, "a").has("push-up")).toBe(false);
  });

  it("says what a set beats", () => {
    const best = bestsFrom(history);
    expect(recordKind(best.get("bench press"), set(3, 72.5))).toBe("weight");
    expect(recordKind(best.get("bench press"), set(10, 65))).toBe("e1rm");
    expect(recordKind(best.get("bench press"), set(5, 70))).toBeNull();
    expect(recordKind(best.get("push-up"), set(21, null))).toBe("reps");
    expect(recordKind(best.get("plank"), set(null, null, 60))).toBe("time");
  });

  it("is never a record the first time an exercise is logged", () => {
    expect(recordKind(undefined, set(10, 100))).toBeNull();
  });

  it("marks one record per exercise in a workout, and only sets actually done", () => {
    const item: PlanItem = {
      id: "i", exerciseId: null, name: "Bench press", measure: "reps", loaded: true, target: null, restS: 90, last: null, progressed: false,
      sets: [
        { id: "s1", reps: 3, weightKg: 72.5, seconds: null, doneId: "l1" },
        { id: "s2", reps: 3, weightKg: 75, seconds: null, doneId: "l2" },
        { id: "s3", reps: 3, weightKg: 100, seconds: null, doneId: null },
      ],
    };
    const r = sessionRecords(item, bestsFrom(history).get("bench press"));
    expect([...r.entries()]).toEqual([["s2", "weight"]]);
  });
});

describe("the best of every exercise", () => {
  const day = (d: number) => new Date(2026, 6, d, 12).getTime();
  const history = [
    w("d", day(20), [{ name: "Bench press", sets: [set(12, 60)] }]),
    w("c", day(12), [{ name: "bench press", sets: [set(8, 70), set(6, 70)] }, { name: "Plank", sets: [set(null, null, 60)] }]),
    w("b", day(8), [{ name: "Bench press", sets: [set(5, 70)] }, { name: "Push-up", sets: [set(14, null)] }, { name: "Plank", sets: [set(null, null, 45)] }]),
    w("a", day(1), [{ name: "Bench press", sets: [set(10, 60)] }, { name: "Push-up", sets: [set(20, null)] }]),
  ];
  const best = (name: string) => personalBests(history).find((b) => b.name === name)!;

  it("is the heaviest set, then the most reps with it, on the day it was first done", () => {
    expect(best("Bench press")).toMatchObject({ set: { weightKg: 70, reps: 8 }, at: day(12), sessionId: "c", sessions: 4, first: { at: day(1), set: { weightKg: 60, reps: 10 } } });
    expect(best("Plank")).toMatchObject({ set: { seconds: 60 }, at: day(12), beaten: true });
  });

  it("lists the newest bests first, and tells a beaten one from a first try", () => {
    expect(personalBests(history).map((b) => [b.name, b.beaten])).toEqual([["Bench press", true], ["Plank", true], ["Push-up", false]]);
  });

  it("says how far it has come", () => {
    expect(gainLine(best("Bench press"), "kg")).toBe("Up 10 kg since July");
    expect(gainLine(best("Bench press"), "lb")).toBe("Up 22 lb since July");
    expect(gainLine(best("Plank"), "kg")).toBe("Up 15s since July");
    expect(gainLine(best("Push-up"), "kg")).toBeNull();
    const reps = personalBests([w("2", day(9), [{ name: "Dip", sets: [set(9, null)] }]), w("1", day(2), [{ name: "Dip", sets: [set(8, null)] }])]);
    expect(gainLine(reps[0], "kg")).toBe("Up 1 rep since July");
  });

  it("knows which workouts set a new best at the time, whatever came later", () => {
    const records = recordsBySession(history);
    expect(records.get("a")).toBeUndefined();
    expect([...records.get("b")!]).toEqual([["bench press", "weight"]]);
    expect([...records.get("c")!]).toEqual([["bench press", "e1rm"], ["plank", "time"]]);
    // 60 kg for 12 is less than 70 kg for 8.
    expect(records.has("d")).toBe(false);
  });
});

describe("one exercise's history", () => {
  const history = [
    w("b", 2000, [{ name: "Bench press", sets: [set(8, 60), set(6, 65)] }]),
    w("a", 1000, [{ name: "bench press", sets: [set(5, 70)] }, { name: "Plank", sets: [set(null, null, 30), set(null, null, 40)] }]),
  ];

  it("lists sessions newest first, matching the name loosely", () => {
    expect(sessionsOf(history, "BENCH PRESS").map((s) => s.at)).toEqual([2000, 1000]);
    expect(sessionsOf(history, "Bench press", 1)).toHaveLength(1);
    expect(sessionsOf(history, "Squat")).toEqual([]);
  });

  it("picks the top set of a session", () => {
    expect(topSet(sessionsOf(history, "Bench press")[0].sets)).toEqual(set(6, 65));
    expect(topSet(sessionsOf(history, "Plank")[0].sets)?.seconds).toBe(40);
    expect(topSet([])).toBeNull();
  });
});

describe("exercises done lately", () => {
  const history = [
    w("b", 2000, [{ name: "Bench press", sets: [set(8, 60)] }, { name: "Plank", sets: [set(null, null, 45)] }]),
    w("a", 1000, [{ name: "bench press", sets: [set(5, 70)] }, { name: "Push-up", sets: [set(20, null)] }]),
  ];

  it("are listed once each, latest first, with the sets of the last time", () => {
    expect(latelyDone(history, 5)).toEqual([
      { name: "Bench press", at: 2000, sets: [set(8, 60)] },
      { name: "Plank", at: 2000, sets: [set(null, null, 45)] },
      { name: "Push-up", at: 1000, sets: [set(20, null)] },
    ]);
  });

  it("stop at the limit and skip what the list shows already", () => {
    expect(latelyDone(history, 2).map((e) => e.name)).toEqual(["Bench press", "Plank"]);
    expect(latelyDone(history, 5, new Set(["BENCH PRESS"])).map((e) => e.name)).toEqual(["Plank", "Push-up"]);
    expect(latelyDone([], 5)).toEqual([]);
  });
});

describe("where the chart's points go", () => {
  it("across by date, so a long break looks like one", () => {
    const at = plot([{ at: 0, value: 50 }, { at: 25, value: 60 }, { at: 100, value: 70 }], 200, 100);
    expect(at.map((p) => p.x)).toEqual([0, 50, 200]);
    // The lowest sits on the floor, the highest at the top.
    expect(at[0].y).toBeCloseTo(100);
    expect(at[2].y).toBeCloseTo(0);
  });

  it("evenly when everything happened at the same moment", () => {
    expect(plot([{ at: 5, value: 50 }, { at: 5, value: 50 }, { at: 5, value: 50 }], 200, 100).map((p) => p.x)).toEqual([0, 100, 200]);
  });

  it("keeps a small change small and a flat line in the middle", () => {
    const [from, to] = plot([{ at: 0, value: 100 }, { at: 10, value: 101 }], 200, 100);
    expect(from.y - to.y).toBeLessThan(15);
    for (const p of plot([{ at: 0, value: 40 }, { at: 10, value: 40 }], 200, 100)) expect(p.y).toBeCloseTo(50);
  });
});

describe("progress chart series", () => {
  it("needs two sessions to compare", () => {
    expect(progressSeries([{ at: 1, sets: [set(5, 60)] }])).toBeNull();
  });

  it("plots the best estimated 1-rep max per session, oldest first, last eight only", () => {
    const sessions = Array.from({ length: 10 }, (_, i) => ({ at: 10 - i, sets: [set(5, 60 + (10 - i))] }));
    const s = progressSeries(sessions)!;
    expect(s.kind).toBe("e1rm");
    expect(s.points).toHaveLength(8);
    expect(s.points[0].at).toBe(3);
    expect(s.points[7].value).toBeCloseTo(70 * (1 + 5 / 30));
  });

  it("uses reps without weight and seconds for holds", () => {
    expect(progressSeries([{ at: 1, sets: [set(10, null)] }, { at: 2, sets: [set(12, null), set(9, null)] }])).toEqual({ kind: "reps", points: [{ at: 1, value: 10 }, { at: 2, value: 12 }] });
    expect(progressSeries([{ at: 1, sets: [set(null, null, 30)] }, { at: 2, sets: [set(null, null, 45)] }])?.kind).toBe("time");
  });
});
