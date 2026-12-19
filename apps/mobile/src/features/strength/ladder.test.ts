import { describe, expect, it } from "vitest";
import { climb, cleared, nextStep } from "./ladder";
import { EXERCISES, exerciseById, kitFor, type BodyweightEquipment, type Exercise, type Kit } from "./library";
import type { LastTime } from "./plan";
import { buildProgram } from "./program";
import { avoidedBy, historyKey, prescribe, type BuildContext, type History, type Level } from "./templates";

const ex = (id: string): Exercise => exerciseById(id)!;
const bw = (...q: BodyweightEquipment[]): Kit => kitFor({ method: "bodyweight", access: "gym", equipment: q });
const LIMITS = ["shoulder", "elbow", "wrist", "lower_back", "knee"] as const;

/** History where each named exercise was done for `sets` sets of `amount` reps (or seconds). */
function did(entries: [string, number, number][]): History {
  const h = new Map<string, LastTime>();
  for (const [id, sets, amount] of entries) {
    const e = ex(id);
    h.set(historyKey(e.name), {
      at: 1,
      sets: Array.from({ length: sets }, () => ({ reps: e.measure === "reps" ? amount : null, seconds: e.measure === "time" ? amount : null, weightKg: null })),
    });
  }
  return h;
}
const c = (history: History, level: Level = "beginner", limitations: (typeof LIMITS)[number][] = []) => ({ history, level, goal: "general" as const, limitations });
// Beginner main work is 3 × 6–10 for bodyweight reps.
const top = (id: string, level: Level = "beginner") => prescribe(ex(id), "main", level, "general").target[1];

describe("calisthenics ladders", () => {
  it("stays on a step until every set reaches the top of the range", () => {
    expect(climb(ex("knee_push_up"), bw(), c(new Map())).exercise.id).toBe("knee_push_up");
    expect(climb(ex("knee_push_up"), bw(), c(did([["knee_push_up", 3, top("knee_push_up") - 1]])))).toMatchObject({ from: null, coach: null });
    // One set isn't a test of the step.
    expect(cleared(ex("knee_push_up"), c(did([["knee_push_up", 1, 30]])))).toBe(false);
  });

  it("moves up once every set reaches the top, and says why the first time", () => {
    const h = did([["knee_push_up", 3, top("knee_push_up")]]);
    const up = climb(ex("knee_push_up"), bw(), c(h));
    expect(up.exercise.id).toBe("push_up");
    expect(up.from?.id).toBe("knee_push_up");
    expect(up.coach?.text).toMatch(/^Moved up from Knee push-up/);
    // Once the new step has been done, it stays, without the note.
    const later = climb(ex("knee_push_up"), bw(), c(new Map([...h, ...did([["push_up", 3, 6]])])));
    expect(later).toMatchObject({ exercise: { id: "push_up" }, coach: null });
  });

  it("uses the same bar whether the step was last done as main or as lighter supporting work", () => {
    // Two supporting sets of 12 still clear a beginner's push-up (top of main work: 10).
    expect(cleared(ex("push_up"), c(did([["push_up", 2, 12]])))).toBe(true);
  });

  it("never moves more than one level above the person's experience, and says how to go on", () => {
    // A beginner who clears feet-elevated push-ups (intermediate): next is archer push-ups (advanced).
    const up = climb(ex("feet_elevated_push_up"), bw(), c(did([["feet_elevated_push_up", 3, 10]])));
    expect(up.exercise.id).toBe("feet_elevated_push_up");
    expect(up.coach?.text).toMatch(/Next step is Archer push-up, an advanced move.*Change setup/);
    expect(climb(ex("feet_elevated_push_up"), bw(), c(did([["feet_elevated_push_up", 3, 15]]), "intermediate")).exercise.id).toBe("archer_push_up");
  });

  it("climbs several steps when the person has already done the ones above (and keeps the latest they haven't cleared)", () => {
    const h = did([
      ["knee_push_up", 3, 10],
      ["push_up", 3, 10],
      ["feet_elevated_push_up", 3, 4],
    ]);
    expect(climb(ex("knee_push_up"), bw(), c(h)).exercise.id).toBe("feet_elevated_push_up");
  });

  it("uses the equipment variant the person has at the next step", () => {
    const h = did([["push_up", 3, 10]]);
    // Step 4 of push-ups has two variants: feet-elevated (no kit) and ring push-ups (rings).
    expect(climb(ex("push_up"), bw("rings"), c(h)).exercise.progression?.step).toBe(4);
    const dips = did([["dip", 4, 8]]);
    expect(climb(ex("dip"), bw("dip_bars", "rings"), c(dips, "intermediate")).exercise.id).toBe("ring_dip");
    expect(climb(ex("dip"), bw("dip_bars", "vest"), c(dips, "intermediate")).exercise.id).toBe("weighted_dip");
  });

  it("explains a missing piece of equipment instead of prescribing it", () => {
    const up = climb(ex("bench_dip"), bw(), c(did([["bench_dip", 3, 10]])));
    expect(up.exercise.id).toBe("bench_dip");
    expect(up.coach?.text).toMatch(/Next step is Negative dip, which needs dip bars\./);
  });

  it("names the equipment the way a sentence would, and both reasons when a step is out of reach twice over", () => {
    const vUp = climb(ex("v_up"), bw(), c(did([["v_up", 3, 10]])));
    expect(vUp.coach?.text).toMatch(/^Next step is Toes-to-bar, an advanced move and needs a pull-up bar\. When you're ready/);
  });

  it("says when the top of a ladder is reached", () => {
    const up = climb(ex("pistol_squat"), bw(), c(did([["pistol_squat", 4, 20]]), "advanced"));
    expect(up.exercise.id).toBe("pistol_squat");
    expect(up.coach?.text).toMatch(/top of this ladder/);
  });

  it("never moves up to something a limitation rules out, or to equipment the person lacks", () => {
    const kits = [bw(), bw("pullup_bar"), bw("rings", "dip_bars", "parallettes", "pullup_bar", "bands", "vest")];
    for (const e of EXERCISES.filter((x) => x.progression)) {
      for (const kit of kits) {
        for (const l of LIMITS) {
          const n = nextStep(e, kit, c(new Map(), "beginner", [l]));
          if (!n) continue;
          expect(avoidedBy(n, [l]), `${e.id} → ${n.id} with ${l}`).toBe(false);
          expect(n.equipment.every((q) => kit.includes(q)), `${e.id} → ${n.id}`).toBe(true);
          expect(n.progression!.step).toBeGreaterThan(e.progression!.step);
        }
      }
    }
  });

  it("says how to keep it hard at the top of a step it already moved up to, and for moves off any ladder", () => {
    const h = did([
      ["inverted_row", 3, 10],
      ["feet_elevated_inverted_row", 3, 10],
    ]);
    expect(climb(ex("inverted_row"), bw(), c(h))).toMatchObject({ exercise: { id: "feet_elevated_inverted_row" }, coach: { text: expect.stringMatching(/top of this ladder/) } });
    expect(climb(ex("plank"), bw(), c(did([["plank", 2, 30]]))).coach?.text).toMatch(/top of the range: hold it a little past/);
    expect(climb(ex("plank"), bw(), c(did([["plank", 2, 25]]))).coach).toBeNull();
  });

  it("leaves weighted variants to weight progression", () => {
    expect(cleared(ex("weighted_pull_up"), c(did([["weighted_pull_up", 5, 30]]), "advanced"))).toBe(false);
  });

  it("moves up inside a real program without repeating an exercise in a session", () => {
    const ctx = (history: History): BuildContext => ({ level: "beginner", unit: "kg", history, newId: () => "x" });
    const input = { method: "bodyweight" as const, kit: bw(), level: "beginner" as const, goal: "general" as const, days: 3, minutes: 45 };
    const before = buildProgram(input, ctx(new Map()));
    const first = before.sessions[0].plan.items.find((i) => i.exerciseId === "push_up")!;
    expect(first).toBeDefined();
    const after = buildProgram(input, ctx(did([["push_up", first.sets.length, first.target![1]]])));
    const items = after.sessions[0].plan.items;
    const moved = items.find((i) => i.coach?.some((c) => c.text.startsWith("Moved up from Push-up")));
    expect(moved?.exerciseId).toBe("feet_elevated_push_up");
    expect(moved?.sets.every((s) => s.reps === moved.target![0])).toBe(true);
    for (const s of after.sessions) expect(new Set(s.plan.items.map((i) => i.exerciseId)).size).toBe(s.plan.items.length);
  });
});
