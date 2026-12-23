import { describe, expect, it } from "vitest";
import { scoreDay, setLogCounts, type Workout } from "./v1.ts";

const workout = (more: Partial<Workout>): Workout => ({ activity: "yoga", start: 600, end: 660, activeSeconds: 3600, categories: ["heart_rate", "platform_record"], km: null, sets: 0, ...more });
const totals = (day: Workout[]) => scoreDay(day).map((s) => `${s.status} ${s.total}`);

describe("rule v1 (scoring-proposal.md §2)", () => {
  it("an hour of yoga with a watch: 170 + 25 + 30", () => expect(scoreDay([workout({})])[0]).toEqual({ status: "accepted", base: 170, verification: 25, performance: 30, factor: 1, total: 225 }));
  it("a 5 km run in 30 minutes on the phone alone is 214", () =>
    expect(totals([workout({ activity: "run", end: 630, activeSeconds: 1800, km: 5, categories: ["location", "motion"] })])).toEqual(["accepted 214"]));
  it("the second workout counts half, the third nothing", () =>
    expect(totals([workout({}), workout({ start: 900, end: 960 }), workout({ start: 1200, end: 1260 })])).toEqual(["accepted 225", "accepted 113", "recorded 0"]));
  it("the same activity within two hours is one workout", () =>
    expect(totals([workout({ end: 630, activeSeconds: 1800 }), workout({ start: 749, end: 779, activeSeconds: 1800 })])).toEqual(["accepted 225", "merged 0"]));
  it("an impossible speed waits for review", () => expect(totals([workout({ activity: "run", km: 30 })])).toEqual(["needs_review 0"]));
  it("an exact half rounds up, except after minutes ending in a third, as the database has always done", () =>
    expect(scoreDay([workout({ activeSeconds: 2440 }), workout({ start: 900, end: 960, activeSeconds: 3560 })]).map((s) => s.performance)).toEqual([16, 29]));
  it("a set log needs six sets, spread out", () => {
    const every = (seconds: number, n: number) => Array.from({ length: n }, (_, i) => i * seconds);
    expect([setLogCounts(every(300, 10), 3600), setLogCounts(every(300, 5), 3600), setLogCounts(every(10, 12), 3600)]).toEqual([true, false, false]);
  });
});
