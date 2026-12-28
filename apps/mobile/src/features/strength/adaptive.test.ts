import { describe, expect, it } from "vitest";
import { climb } from "./ladder";
import { ACCESS, EXERCISES, exerciseById, kitFor, type Exercise } from "./library";
import type { LastTime, LoggedSets } from "./plan";
import { NO_OVERRIDES, overridesOf, readServerPrefs, toPayload, DEFAULT_PREFS, withoutSwap, withPain, withSwap } from "./prefs";
import { buildProgram } from "./program";
import { buildItem, historyKey, prescribe, type BuildContext, type History } from "./templates";

// Adaptive progression (docs/training-programming.md, "Progression"): falling short, easing back in after a
// break, stepping down a ladder, and the athlete's own swaps and "this hurts".
const DAY = 86_400_000;
const NOW = Date.UTC(2026, 11, 19, 12);
const ex = (id: string): Exercise => exerciseById(id)!;
let n = 0;
const ctx = (history: History, over: Partial<BuildContext> = {}): BuildContext => ({ level: "intermediate", unit: "kg", history, newId: () => `a${n++}`, goal: "muscle", now: NOW, ...over });
const sets = (count: number, reps: number, kg: number | null): LoggedSets["sets"] => Array.from({ length: count }, () => ({ reps, seconds: null, weightKg: kg }));
const hist = (name: string, last: LoggedSets, before?: LoggedSets): History => new Map<string, LastTime>([[historyKey(name), { ...last, ...(before ? { before } : {}) }]]);
const bench = ex("bench_press");
// Intermediate, build muscle, main lift: 4 × 6–10.
const [LO, HI] = prescribe(bench, "main", "intermediate", "muscle").target;

describe("loaded lifts", () => {
  it("moves up a step when every set reached the top (double progression, unchanged)", () => {
    const i = buildItem(bench, "main", ctx(hist("Bench press", { at: NOW - 3 * DAY, sets: sets(4, HI, 80) })));
    expect(i.progressed).toBe(true);
    expect(i.sets.map((s) => [s.reps, s.weightKg])).toEqual(Array(4).fill([LO, 82.5]));
    expect(i.coach).toBeUndefined();
  });

  it("keeps the weight after one session that fell short, and says the target", () => {
    const i = buildItem(bench, "main", ctx(hist("Bench press", { at: NOW - 3 * DAY, sets: [...sets(2, 8, 80), ...sets(2, LO - 2, 80)] })));
    expect(i.sets.every((s) => s.weightKg === 80)).toBe(true);
    expect(i.coach).toEqual([{ tone: "info", short: "Same weight again", kg: i.sets[0].weightKg, text: `Same weight again: aim for at least ${LO} reps on every set.` }]);
  });

  it("takes about 10% off after falling short twice in a row at the same weight", () => {
    const short = (at: number) => ({ at, sets: [...sets(2, 7, 100), ...sets(2, LO - 1, 100)] });
    const i = buildItem(bench, "main", ctx(hist("Bench press", short(NOW - 3 * DAY), short(NOW - 6 * DAY))));
    expect(i.sets.map((s) => [s.reps, s.weightKg])).toEqual(Array(4).fill([LO, 90]));
    expect(i.coach?.[0]).toMatchObject({ tone: "down", text: expect.stringMatching(/^Lighter today: the last two times, some sets fell short of 6 reps at 100 kg/) });
  });

  it("doesn't back off when the earlier miss was at a lower weight (it went up since)", () => {
    const i = buildItem(bench, "main", ctx(hist("Bench press", { at: NOW - 3 * DAY, sets: sets(4, LO - 1, 102.5) }, { at: NOW - 6 * DAY, sets: sets(4, LO - 1, 100) })));
    expect(i.sets[0].weightKg).toBe(102.5);
    expect(i.coach?.[0].tone).toBe("info");
  });

  it("rounds the back-off to the nearest plate step, in pounds too, and always at least one step", () => {
    const lb = (kg: number) => kg / 2.2046226218;
    const short = (at: number, kg: number) => ({ at, sets: sets(4, 2, kg) });
    const twice = (kg: number, unit: "kg" | "lb") => buildItem(bench, "main", ctx(hist("Bench press", short(NOW - DAY, kg), short(NOW - 4 * DAY, kg)), { unit })).sets[0].weightKg!;
    expect(Math.round(twice(lb(225), "lb") * 2.2046226218)).toBe(205);
    expect(twice(5, "kg")).toBe(2.5);
  });

  it("eases back in after 14 days away: about 10% lighter, one set fewer, reps from the bottom", () => {
    const i = buildItem(bench, "main", ctx(hist("Bench press", { at: NOW - 30 * DAY, sets: sets(4, HI, 80) })));
    expect(i.sets.map((s) => [s.reps, s.weightKg])).toEqual(Array(3).fill([LO, 72.5]));
    expect(i.progressed).toBe(false);
    expect(i.coach?.[0]).toEqual({ tone: "down", short: "First time in 4 weeks", kg: i.sets[0].weightKg, text: "First time in 4 weeks: about 10% lighter and one set fewer, to ease back in." });
    // 13 days isn't a break; and without a date nothing is.
    expect(buildItem(bench, "main", ctx(hist("Bench press", { at: NOW - 13 * DAY, sets: sets(4, 8, 80) }))).coach).toBeUndefined();
    expect(buildItem(bench, "main", ctx(hist("Bench press", { at: NOW - 30 * DAY, sets: sets(4, 8, 80) }), { now: undefined })).sets).toHaveLength(4);
  });

  it("eases bodyweight moves back in with one set fewer", () => {
    const i = buildItem(ex("push_up"), "main", ctx(hist("Push-up", { at: NOW - 20 * DAY, sets: sets(4, 12, null) })));
    expect(i.sets).toHaveLength(3);
    expect(i.coach?.[0].text).toBe("First time in 2 weeks: one set fewer, to ease back in.");
  });
});

describe("bodyweight ladders going down", () => {
  const bw = kitFor({ method: "bodyweight", access: "gym", equipment: [] });
  const c = (h: History) => ({ history: h, level: "beginner" as const, goal: "general" as const, limitations: [] });
  // Beginner main bodyweight work: 6–10 reps.
  const failed = (at: number) => ({ at, sets: sets(3, 3, null) });

  it("steps down after every set fell under the range twice running, and says why", () => {
    const up = climb(ex("push_up"), bw, c(hist("Push-up", failed(NOW - DAY), failed(NOW - 4 * DAY))));
    expect(up.exercise.id).toBe("knee_push_up");
    expect(up.coach).toEqual({ tone: "down", short: "A step down from Push-up", text: "Knee push-up today: the last two times, every set of Push-up was under 6. Build up here and Push-up comes back." });
  });

  it("one bad day doesn't step down", () => {
    expect(climb(ex("push_up"), bw, c(hist("Push-up", failed(NOW - DAY), { at: NOW - 4 * DAY, sets: sets(3, 8, null) }))).exercise.id).toBe("push_up");
  });

  it("brings the harder step back once the easier one is mastered again", () => {
    const h = new Map<string, LastTime>([
      [historyKey("Push-up"), { ...failed(NOW - 10 * DAY), before: failed(NOW - 13 * DAY) }],
      [historyKey("Knee push-up"), { at: NOW - DAY, sets: sets(3, 10, null) }],
    ]);
    expect(climb(ex("push_up"), bw, c(h)).exercise.id).toBe("push_up");
    // Not yet mastered: stays down.
    h.set(historyKey("Knee push-up"), { at: NOW - DAY, sets: sets(3, 7, null) });
    expect(climb(ex("push_up"), bw, c(h)).exercise.id).toBe("knee_push_up");
  });
});

describe("the athlete's own changes", () => {
  const gym = ACCESS[0].equipment;
  const input = { method: "gym" as const, kit: gym, level: "intermediate" as const, goal: "muscle" as const, days: 4, minutes: 60 };
  const ids = (p: ReturnType<typeof buildProgram>) => p.sessions.flatMap((s) => s.plan.items.map((i) => i.exerciseId));
  const coach = (p: ReturnType<typeof buildProgram>) => p.sessions.flatMap((s) => s.plan.items.flatMap((i) => i.coach ?? []).map((c) => c.text));

  it("leaves out an exercise that hurt, says what replaced it, and points to a professional", () => {
    expect(ids(buildProgram(input, ctx(new Map())))).toContain("bench_press");
    const p = buildProgram(input, ctx(new Map(), { pain: new Set(["bench_press"]) }));
    expect(ids(p)).not.toContain("bench_press");
    expect(coach(p).find((t) => t.startsWith("Instead of Bench press"))).toMatch(/which you said hurt\. If the pain carries on, stop and see a physio or doctor\./);
  });

  it("uses the athlete's swap wherever the exercise would come up, and says so", () => {
    const p = buildProgram(input, ctx(new Map(), { swaps: { bench_press: "db_bench_press" } }));
    expect(ids(p)).not.toContain("bench_press");
    expect(coach(p)).toContain("Your swap: Dumbbell bench press instead of Bench press.");
    for (const s of p.sessions) expect(new Set(s.plan.items.map((i) => i.exerciseId)).size).toBe(s.plan.items.length);
  });

  it("ignores a swap the equipment or the pain list doesn't allow", () => {
    const home = kitFor({ method: "gym", access: "dumbbells", equipment: [] });
    const p = buildProgram({ ...input, kit: home }, ctx(new Map(), { swaps: { db_bench_press: "bench_press" } }));
    expect(ids(p)).not.toContain("bench_press");
    const hurt = buildProgram(input, ctx(new Map(), { swaps: { bench_press: "db_bench_press" }, pain: new Set(["db_bench_press"]) }));
    expect(ids(hurt)).not.toContain("db_bench_press");
  });
});

describe("saving the changes", () => {
  it("never chains swaps and replaces an older one", () => {
    let o = withSwap(NO_OVERRIDES, "bench_press", "db_bench_press");
    o = withSwap(o, "db_bench_press", "push_up");
    expect(o.swaps).toEqual({ bench_press: "push_up", db_bench_press: "push_up" });
    expect(withSwap(o, "bench_press", "bench_press").swaps).toEqual({ db_bench_press: "push_up" });
    expect(withoutSwap(o, "bench_press").swaps).toEqual({ db_bench_press: "push_up" });
  });

  it("keeps one pain entry per exercise, newest last, at most 12", () => {
    let o = NO_OVERRIDES;
    for (let k = 0; k < 25; k++) o = withPain(o, `e${k}`, k);
    o = withPain(o, "e20", 99);
    expect(o.pain).toHaveLength(12);
    expect(o.pain.at(-1)).toEqual({ id: "e20", at: 99 });
  });

  it("stays well inside the account's 4 KB limit with full lists of the longest exercise ids", () => {
    const longest = [...EXERCISES].sort((a, b) => b.id.length - a.id.length).map((e) => e.id);
    let o = NO_OVERRIDES;
    for (let k = 0; k < 12; k++) o = withPain(withSwap(o, longest[k], longest[k + 12]), longest[k + 24], Date.now());
    const prefs = { ...DEFAULT_PREFS, overrides: o, setup: { mode: "plan" as const, goal: "muscle" as const, days: 6, weekdays: [0, 1, 2, 3, 4, 5], minutes: 90 as const, split: "ppl" as const, priorities: ["chest" as const, "back" as const], limitations: ["shoulder" as const, "elbow" as const, "wrist" as const, "lower_back" as const, "knee" as const] } };
    expect(new TextEncoder().encode(JSON.stringify(toPayload(prefs))).length).toBeLessThan(3500);
  });

  it("round-trips through the account copy, and reads an unreadable list as none", () => {
    const prefs = { ...DEFAULT_PREFS, overrides: withPain(withSwap(NO_OVERRIDES, "bench_press", "db_bench_press"), "dip", 5) };
    expect(readServerPrefs({ prefs: toPayload(prefs), updated_at: "2026-12-19T10:00:00Z" })?.prefs.overrides).toEqual(prefs.overrides);
    expect(overridesOf({ swaps: "nope", pain: [{ id: 1 }] })).toEqual(NO_OVERRIDES);
    expect(readServerPrefs({ prefs: { ...toPayload(DEFAULT_PREFS), overrides: undefined }, updated_at: "2026-12-19T10:00:00Z" })?.prefs.overrides).toEqual(NO_OVERRIDES);
  });
});
