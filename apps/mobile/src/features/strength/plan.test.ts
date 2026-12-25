import { describe, expect, it } from "vitest";
import { EXERCISES } from "./library";
import { addSet, asRoutine, estimateMinutes, markDone, moveItem, moveTo, nextSet, reconcile, removeItem, removeSet, reorderItems, replaceItem, sessionLine, setProblem, setsFollowing, updateSet, type Plan, type PlanItem } from "./plan";
import { formatSeconds, formatWeight, fromKg, parseNumber, toKg } from "./units";

let n = 0;
const newId = () => `n${n++}`;

const item = (id: string, name: string, sets = 3): PlanItem => ({
  id,
  exerciseId: null,
  name,
  measure: "reps",
  loaded: true,
  target: [8, 12],
  restS: 90,
  last: null,
  progressed: false,
  sets: Array.from({ length: sets }, (_, k) => ({ id: `${id}s${k}`, reps: 10, seconds: null, weightKg: 60, doneId: null })),
});

const plan = (...items: PlanItem[]): Plan => ({ title: "Test", focus: null, items });
const describeName = (s: { exercise: string }) => ({ exerciseId: null, name: s.exercise, measure: "reps" as const, loaded: true, target: null, restS: 90 });

describe("the set to do next", () => {
  const at = (p: Plan, on?: string | null) => {
    const next = nextSet(p, on);
    return next && [next.item.id, next.index];
  };
  const p = plan(item("a", "A", 2), item("b", "B", 2), item("c", "C", 2));

  it("goes down the plan, set by set", () => {
    expect(at(p)).toEqual(["a", 0]);
    expect(at(markDone(p, "a", "as0", "l1"))).toEqual(["a", 1]);
    expect(at(markDone(markDone(p, "a", "as0", "l1"), "a", "as1", "l2"))).toEqual(["b", 0]);
  });

  it("stays on the exercise the person went to, until it is done, and then returns to what was skipped", () => {
    expect(at(p, "b")).toEqual(["b", 0]);
    const half = markDone(p, "b", "bs0", "l1");
    expect(at(half, "b")).toEqual(["b", 1]);
    expect(at(markDone(half, "b", "bs1", "l2"), "b")).toEqual(["a", 0]);
  });

  it("falls back to the plan when that exercise is gone, and ends when every set is done", () => {
    expect(at(p, "gone")).toEqual(["a", 0]);
    expect(at(p, null)).toEqual(["a", 0]);
    expect(at(plan(), "a")).toBeNull();
    expect(at(markDone(plan(item("a", "A", 1)), "a", "as0", "l1"), "a")).toBeNull();
  });
});

describe("editing a plan", () => {
  it("reorders exercises and ignores moves off the ends", () => {
    const p = plan(item("a", "A"), item("b", "B"));
    expect(moveItem(p, "b", -1).items.map((i) => i.id)).toEqual(["b", "a"]);
    expect(moveItem(p, "a", -1)).toBe(p);
  });

  it("removes an exercise, but keeps sets that were already done", () => {
    const p = markDone(plan(item("a", "A"), item("b", "B")), "a", "as0", "logged1");
    const after = removeItem(p, "a");
    expect(after.items.map((i) => [i.id, i.sets.length])).toEqual([["a", 1], ["b", 3]]);
    expect(removeItem(after, "b").items).toHaveLength(1);
  });

  it("swaps an exercise keeping the set count", () => {
    const p = replaceItem(plan(item("a", "Squat", 4)), "a", item("b", "Leg press", 3), newId);
    expect(p.items.map((i) => [i.name, i.sets.length])).toEqual([["Leg press", 4]]);
  });

  it("swapping mid-exercise keeps what was lifted and moves the rest to the new exercise", () => {
    const p = markDone(plan(item("a", "Squat", 4)), "a", "as0", "logged1");
    const after = replaceItem(p, "a", item("b", "Leg press", 3), newId);
    expect(after.items.map((i) => [i.name, i.sets.length])).toEqual([["Squat", 1], ["Leg press", 3]]);
    expect(after.items[0].sets[0].doneId).toBe("logged1");
  });

  it("adds a set like the last one", () => {
    const p = addSet(updateSet(plan(item("a", "A", 1)), "a", "as0", { reps: 7 }), "a", newId);
    expect(p.items[0].sets.map((s) => [s.reps, s.weightKg, s.doneId])).toEqual([[7, 60], [7, 60]].map((x) => [...x, null]));
  });

  it("removes planned sets but never a done one", () => {
    const p = markDone(plan(item("a", "A", 2)), "a", "as0", "logged1");
    expect(removeSet(p, "a", "as0").items[0].sets).toHaveLength(2);
    expect(removeSet(p, "a", "as1").items[0].sets).toHaveLength(1);
  });

  it("carries a new weight forward to the sets not done yet", () => {
    const p = markDone(plan(item("a", "A", 3)), "a", "as0", "logged1");
    const after = updateSet(p, "a", "as1", { weightKg: 65, follow: setsFollowing(p.items[0], "as1") });
    expect(after.items[0].sets.map((s) => s.weightKg)).toEqual([60, 65, 65]);
    // Only a weight: the reps of the other sets stay their own.
    expect(updateSet(p, "a", "as1", { reps: 5, follow: ["as2"] }).items[0].sets.map((s) => s.reps)).toEqual([10, 5, 10]);
  });

  it("leaves a lighter last set alone, also when typing passes its weight", () => {
    const start = updateSet(plan(item("a", "A", 3)), "a", "as2", { weightKg: 10 }); // 60, 60, 10
    const follow = setsFollowing(start.items[0], "as0");
    const typed = [1, 10, 1, 12].reduce((p, weightKg) => updateSet(p, "a", "as0", { weightKg, follow }), start);
    expect(typed.items[0].sets.map((s) => s.weightKg)).toEqual([12, 12, 10]);
  });

  it("checks set values before logging", () => {
    expect(setProblem({ measure: "reps" }, { reps: 0, seconds: null, weightKg: null })).toMatch(/reps/);
    expect(setProblem({ measure: "reps" }, { reps: 10, seconds: null, weightKg: 600 })).toMatch(/Weight/);
    expect(setProblem({ measure: "time" }, { reps: null, seconds: 45, weightKg: null })).toBeNull();
  });

  it("turns a finished plan into a routine with nothing done", () => {
    const r = asRoutine(markDone(plan(item("a", "A")), "a", "as0", "logged1"), newId);
    expect(r.items[0].sets.every((s) => s.doneId === null)).toBe(true);
    expect(r.items[0].sets[0].weightKg).toBe(60);
  });

  it("saves a routine without that day's reasons, and opens it with the last time as it is now", () => {
    const told: PlanItem = { ...item("a", "A"), progressed: true, coach: [{ tone: "info", text: "Same weight again" }], last: { at: 1, sets: [] } };
    const saved = asRoutine(plan(told), newId).items[0];
    expect(saved).toMatchObject({ progressed: false, last: null });
    expect(saved.coach).toBeUndefined();
    const now = { at: 9, sets: [{ reps: 8, seconds: null, weightKg: 65 }] };
    expect(asRoutine(plan(told), newId, (name) => (name === "A" ? now : null)).items[0].last).toEqual(now);
  });

  it("estimates the length from sets and rest", () => {
    expect(estimateMinutes(plan(item("a", "A", 4), item("b", "B", 4), item("c", "C", 4)))).toBe(25);
  });
});

describe("reconciling with logged sets", () => {
  const logged = (id: string, exercise: string, deleted = false) => ({ id, exercise, reps: 8, durationS: null, weightKg: 50, deleted });

  it("rebuilds a plan from sets logged without one (recovered on another phone)", () => {
    const p = reconcile(plan(), [logged("1", "Squat"), logged("2", "Squat"), logged("3", "Bench")], describeName);
    expect(p.items.map((i) => [i.name, i.sets.length])).toEqual([["Squat", 2], ["Bench", 1]]);
    expect(p.items[0].sets.every((s) => s.doneId)).toBe(true);
  });

  it("puts a set whose log was removed back to planned", () => {
    const p = markDone(plan(item("a", "Squat")), "a", "as0", "1");
    expect(reconcile(p, [logged("1", "Squat", true)], describeName).items[0].sets[0].doneId).toBeNull();
  });

  it("leaves a plan that matches alone", () => {
    const p = markDone(plan(item("a", "Squat")), "a", "as0", "1");
    expect(reconcile(p, [logged("1", "Squat")], describeName).items[0].sets).toHaveLength(3);
  });
});

describe("units", () => {
  it("round-trips pounds through the database's 0.1 kg", () => {
    for (const lb of [45, 135, 137.5, 225, 315]) expect(fromKg(toKg(lb, "lb"), "lb")).toBe(lb);
    expect(formatWeight(61.2, "lb")).toBe("135 lb");
    expect(formatWeight(62.5, "kg")).toBe("62.5 kg");
  });

  it("parses typed numbers", () => {
    expect(parseNumber("62,5")).toBe(62.5);
    expect(parseNumber("")).toBeNull();
    expect(parseNumber("abc")).toBeNaN();
  });

  it("formats holds", () => {
    expect(formatSeconds(45)).toBe("45s");
    expect(formatSeconds(90)).toBe("1:30");
    expect(formatSeconds(120)).toBe("2 min");
  });
});

describe("a session in a line", () => {
  const line = (...names: string[]) => sessionLine(names.map((name) => ({ name })));

  it("names what comes first and counts the rest", () => {
    expect(line("Goblet squat", "Dumbbell bench press", "Seated cable row", "Cable fly", "Lateral raise", "Plank")).toBe("Goblet squat, dumbbell bench press and 4 more");
    expect(line("Goblet squat", "Romanian deadlift", "L-sit")).toBe("Goblet squat, Romanian deadlift and L-sit");
    expect(line("Push-up", "V-up")).toBe("Push-up and V-up");
    expect(line("Push-up")).toBe("Push-up");
    expect(line()).toBe("");
  });

  it("keeps every library name readable after a comma", () => {
    for (const e of EXERCISES) expect(line("Plank", e.name)).toMatch(/^Plank and ([a-z]|[A-Z][A-Z-]|Bulgarian|Nordic|Pallof|Romanian|Russian)/);
  });
});

describe("reordering", () => {
  const item = (id: string): PlanItem => ({ id, exerciseId: null, name: id, measure: "reps", loaded: true, target: null, restS: 60, last: null, progressed: false, sets: [] });
  const plan: Plan = { title: "t", focus: null, items: [item("a"), item("b"), item("c")] };

  it("puts exercises in the order given, keeping any it wasn't told about", () => {
    expect(reorderItems(plan, ["c", "a", "b"]).items.map((i) => i.id)).toEqual(["c", "a", "b"]);
    expect(reorderItems(plan, ["b", "zzz"]).items.map((i) => i.id)).toEqual(["b", "a", "c"]);
  });

  it("moves one entry to a new place", () => {
    expect(moveTo(["a", "b", "c", "d"], 0, 2)).toEqual(["b", "c", "a", "d"]);
    expect(moveTo(["a", "b", "c", "d"], 3, 0)).toEqual(["d", "a", "b", "c"]);
    expect(moveTo(["a", "b"], 1, 9)).toEqual(["a", "b"]);
    expect(moveTo(["a", "b"], 5, 0)).toEqual(["a", "b"]);
  });
});
