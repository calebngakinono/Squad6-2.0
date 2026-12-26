import { describe, expect, it } from "vitest";
import { lastTimeLine, notesOf, setsLine, targetLine, weightLine } from "./lines";
import type { PlanItem } from "./plan";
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
