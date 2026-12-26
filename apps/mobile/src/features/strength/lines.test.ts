import { describe, expect, it } from "vitest";
import { aimLine, finishLine, holdLine, lastTimeLine, notesOf, progressLine, setLine, setsLine, targetLine, weightLine } from "./lines";
import { markDone, type Plan, type PlanItem } from "./plan";
import { toKg } from "./units";

const lb = (v: number) => toKg(v, "lb");
const item = (p: Partial<PlanItem> & { weights?: (number | null)[] } = {}): PlanItem => {
  const { weights = [lb(30), lb(30), lb(30)], ...rest } = p;
  return {
    id: "i", exerciseId: "bulgarian_split_squat", name: "Bulgarian split squat", measure: "reps", loaded: true, target: [8, 12], restS: 90, progressed: false,
    last: { at: 0, sets: [12, 12, 12].map((reps) => ({ reps, seconds: null, weightKg: lb(25) })) },
    sets: weights.map((weightKg, k) => ({ id: `s${k}`, reps: 8, seconds: null, weightKg, doneId: null })),
    ...rest,
  };
};

describe("what an exercise says about itself", () => {
  it("names the target and the last time", () => {
    expect(targetLine(item())).toBe("3 × 8–12 reps");
    expect(targetLine(item({ measure: "time", target: [30, 45] }))).toBe("3 × 30–45s");
    expect(targetLine(item({ target: null }))).toBeNull();
    expect(lastTimeLine(item(), "lb")).toBe("Last time 25 lb × 12, 12, 12");
    expect(lastTimeLine(item({ last: null }), "lb")).toBeNull();
  });

  it("lists sets as they were done, each weight with its own reps", () => {
    const set = (weightKg: number | null, reps: number | null, seconds: number | null = null) => ({ weightKg, reps, seconds });
    expect(setsLine([set(lb(80), 10), set(lb(80), 10), set(lb(80), 9)], "lb")).toBe("80 lb × 10, 10, 9");
    expect(setsLine([set(60, 8), set(60, 7), set(55, 10)], "kg")).toBe("60 kg × 8, 7 ∙ 55 kg × 10");
    expect(setsLine([set(null, 12), set(null, 10)], "lb")).toBe("12, 10 reps");
    expect(setsLine([set(null, 1)], "lb")).toBe("1 rep");
    expect(setsLine([set(null, 8), set(lb(25), 5)], "lb")).toBe("8 reps ∙ 25 lb × 5");
    expect(setsLine([set(null, null, 45), set(null, null, 90)], "lb")).toBe("45s, 1:30");
    expect(setsLine([], "lb")).toBe("");
    // Never the heaviest weight with the reps of a lighter one.
    expect(lastTimeLine(item({ last: { at: 0, sets: [set(60, 8), set(50, 12)] } }), "kg")).toBe("Last time 60 kg × 8 ∙ 50 kg × 12");
  });

  it("gives today's weight, or the spread when the sets differ", () => {
    expect(weightLine(item(), "lb")).toBe("30");
    expect(weightLine(item({ weights: [lb(30), lb(30), lb(25)] }), "lb")).toBe("25–30");
    expect(weightLine(item({ weights: [null, null] }), "lb")).toBeNull();
    expect(weightLine(item({ loaded: false }), "lb")).toBeNull();
  });
});

describe("what is different today", () => {
  const short = (i: PlanItem) => notesOf(i, "lb").map((c) => c.short);

  it("says a weight went up, and why, until they pick another weight", () => {
    expect(short(item({ progressed: true }))).toEqual(["Up 5 lb"]);
    expect(notesOf(item({ progressed: true, last: { at: 0, sets: [{ reps: 12, seconds: null, weightKg: 60 }] }, weights: [62.5] }), "kg")[0].text).toMatch(/^Up 2\.5 kg: you reached the top/);
    for (const weights of [[lb(45), lb(45)], [lb(25), lb(25)], [null]]) expect(short(item({ progressed: true, weights }))).toEqual([]);
    expect(short(item({ progressed: false }))).toEqual([]);
  });

  it("drops a note about a weight once another weight is planned", () => {
    const lighter = { tone: "down", short: "Lighter today", text: "Lighter today: …", kg: lb(30) } as const;
    const swap = { tone: "info", short: "Your swap for Back squat", text: "…" } as const;
    expect(short(item({ coach: [swap, lighter] }))).toEqual(["Your swap for Back squat", "Lighter today"]);
    expect(short(item({ coach: [swap, lighter], weights: [lb(40)] }))).toEqual(["Your swap for Back squat"]);
  });
});

describe("a workout under way", () => {
  const set = (weightKg: number | null, reps: number | null, seconds: number | null = null) => ({ weightKg, reps, seconds });

  it("says what a set aims for", () => {
    expect(aimLine(item())).toBe("8–12 reps");
    expect(aimLine(item({ target: [5, 5] }))).toBe("5 reps");
    expect(aimLine(item({ measure: "time", target: [30, 45] }))).toBe("30–45 seconds");
    expect(aimLine(item({ target: null }))).toBeNull();
  });

  it("writes one set short, and reads it out in full", () => {
    expect(setLine(item(), set(lb(135), 8), "lb")).toEqual({ text: "135×8", spoken: "135 lb, 8 reps" });
    expect(setLine(item(), set(lb(135), 1), "lb").spoken).toBe("135 lb, 1 rep");
    expect(setLine(item({ loaded: false }), set(null, 12), "lb")).toEqual({ text: "12", spoken: "12 reps" });
    expect(setLine(item(), set(null, 10), "lb").text).toBe("10");
    expect(setLine(item({ measure: "time" }), set(null, null, 90), "lb").text).toBe("1:30");
    for (const empty of [item(), item({ measure: "time" })]) expect(setLine(empty, set(null, null), "lb")).toEqual({ text: "–", spoken: "no numbers yet" });
  });

  const plan = (...sets: number[]): Plan => ({ title: "T", focus: null, items: sets.map((k, i) => ({ ...item({ weights: Array.from({ length: k }, () => 60) }), id: `e${i}` })) });
  /** The first `n` sets of the plan logged. */
  const logged = (p: Plan, n: number) => p.items.flatMap((i) => i.sets.map((s) => [i.id, s.id] as const)).slice(0, n).reduce((q, [i, s]) => markDone(q, i, s, `${i}${s}`), p);

  it("counts how far it is", () => {
    expect(progressLine(plan(3, 3, 2))).toBe("0 of 8 sets done");
    expect(progressLine(logged(plan(3, 3, 2), 4))).toBe("4 of 8 sets done");
    expect(progressLine(logged(plan(3, 3, 2), 8))).toBe("All 8 sets done");
    expect(progressLine(logged(plan(1), 1))).toBe("The set is done");
  });

  it("says before the finish what is logged, and whether that can earn points", () => {
    expect(finishLine(plan(3, 3, 2))).toBe("No sets are logged. Points need at least six.");
    expect(finishLine(logged(plan(3, 3, 2), 5))).toBe("5 of 8 sets are logged. Points need at least six.");
    expect(finishLine(logged(plan(3, 3, 2), 6))).toBe("6 of 8 sets are logged.");
    expect(finishLine(logged(plan(3, 3, 2), 8))).toBe("All 8 sets are logged.");
    expect(finishLine(logged(plan(1), 1))).toBe("One set is logged. Points need at least six.");
  });

  it("tells someone in a timed set what to do", () => {
    expect(holdLine("ready", 45)).toBe("Get into position");
    expect(holdLine("holding", 45)).toBe("Aim for 45 seconds");
    expect(holdLine("holding", null)).toBe("Stop when you're done");
    expect(holdLine("reached", 45)).toBe("45 seconds reached");
  });
});
