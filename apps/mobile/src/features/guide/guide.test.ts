import { describe, expect, it } from "vitest";
import { addStep, advance, moveStep, position, removeStep, skip, totals, updateStep, type GuideStep, type Mark } from "./model";
import { canPlan, emptyPlan, fromTemplate, PLANNABLE, rebuild, templateById, templatesFor, TEMPLATES } from "./templates";

let n = 0;
const newId = () => `s${n++}`;
const start: Mark[] = [{ index: 0, sec: 0, m: 0 }];
const st = (target: GuideStep["target"]): GuideStep => ({ id: newId(), kind: "work", label: "x", target });

describe("moving through steps", () => {
  const steps = [st({ kind: "time", seconds: 60 }), st({ kind: "distance", meters: 400 }), st({ kind: "time", seconds: 90 }), st({ kind: "open" })];

  it("ends a time step exactly at its length, even when caught up late", () => {
    const marks = advance(steps, start, 75, 50);
    expect(marks[1]).toEqual({ index: 1, sec: 60, m: 50 });
    expect(position(steps, marks, 75, 50)).toMatchObject({ index: 1, left: { kind: "distance", meters: 400 } }); // counts from where the catch-up found it
  });

  it("ends a distance step once GPS covers it, then carries on", () => {
    const marks = advance(steps, advance(steps, start, 61, 0), 200, 460);
    expect(marks.map((m) => m.index)).toEqual([0, 1, 2]);
    expect(marks[2]).toMatchObject({ sec: 200, m: 400 });
    expect(position(steps, marks, 230, 460)).toMatchObject({ index: 2, left: { kind: "time", seconds: 60 } });
  });

  it("waits for Next on distance without GPS (a pool) and on open steps", () => {
    const marks = advance(steps, start, 61, null);
    expect(position(steps, marks, 500, null)).toMatchObject({ index: 1, left: { kind: "tap" } });
    const later = advance(steps, [...marks, { index: 2, sec: 500, m: 0 }], 600, null);
    expect(position(steps, later, 600, null)).toMatchObject({ index: 3, left: { kind: "open" } });
  });

  it("Next marks the current step done now", () => {
    const marks = skip(start, steps, 20, 10);
    expect(marks[1]).toEqual({ index: 1, sec: 20, m: 10 });
  });

  it("reports the plan complete after the last step", () => {
    const short = [st({ kind: "time", seconds: 30 })];
    const marks = advance(short, start, 31, null);
    expect(position(short, marks, 31, null).complete).toBe(true);
    expect(skip(marks, short, 40, null)).toHaveLength(2); // nothing past the end
  });
});

describe("editing", () => {
  const plan = fromTemplate(templateById("run_intervals")!, "run", newId);

  it("turns into a custom plan when a single step is edited", () => {
    const edited = updateStep(plan, plan.steps[0].id, { target: { kind: "time", seconds: 300 } });
    expect(edited.templateId).toBeNull();
    expect(edited.steps[0].target).toEqual({ kind: "time", seconds: 300 });
  });

  it("never removes or moves a step already reached", () => {
    expect(removeStep(plan, plan.steps[0].id, 1)).toBe(plan);
    expect(moveStep(plan, plan.steps[1].id, -1, 1)).toBe(plan);
    expect(moveStep(plan, plan.steps[2].id, -1, 1).steps[1].id).toBe(plan.steps[2].id);
  });

  it("adds steps to a plan built from scratch", () => {
    const p = addStep(emptyPlan("walk"), { kind: "work", label: "Walk", target: { kind: "time", seconds: 600 } }, newId);
    expect(p.steps).toHaveLength(1);
  });
});

describe("templates", () => {
  it("every plannable activity has suggestions, and each builds a sensible plan", () => {
    for (const a of PLANNABLE) {
      expect(templatesFor(a).length, a).toBeGreaterThanOrEqual(2);
      for (const t of templatesFor(a)) {
        const plan = fromTemplate(t, a, newId);
        expect(plan.steps.length, t.id).toBeGreaterThan(0);
        for (const s of plan.steps) {
          if (s.target.kind === "time") expect(s.target.seconds, t.id).toBeGreaterThan(0);
          if (s.target.kind === "distance") expect(s.target.meters, t.id).toBeGreaterThan(0);
        }
      }
    }
    expect(canPlan("other")).toBe(false);
    expect(canPlan("strength")).toBe(false);
  });

  it("has unique ids", () => {
    expect(new Set(TEMPLATES.map((t) => t.id)).size).toBe(TEMPLATES.length);
  });

  it("builds intervals: warm-up, repeats with recovery between, cool-down", () => {
    const plan = fromTemplate(templateById("run_intervals")!, "run", newId);
    expect(plan.steps.map((s) => s.kind)).toEqual(["warmup", ...Array(11).fill(0).map((_, i) => (i % 2 ? "easy" : "work")), "cooldown"]);
    expect(plan.steps[1]).toMatchObject({ label: "Run fast 1 of 6", target: { kind: "distance", meters: 400 } });
    expect(totals(plan.steps)).toEqual({ seconds: 20 * 60 + 5 * 90, meters: 2400, open: 0 });
  });

  it("rebuilds from new settings and moves, and keeps settings in range", () => {
    const plan = fromTemplate(templateById("hiit_circuit")!, "hiit", newId);
    const fewer = rebuild(plan, newId, { rounds: 1 }, ["Burpees", "Plank"]);
    expect(fewer.steps.map((s) => s.label)).toEqual(["Burpees", "Rest", "Plank"]);
    expect(rebuild(plan, newId, { rounds: 99 }).values!.rounds).toBe(10);
  });

  it("gives yoga poses done on each side twice the time", () => {
    const plan = fromTemplate(templateById("yoga_morning")!, "yoga", newId);
    const lunge = plan.steps.find((s) => s.label.startsWith("Low lunge"))!;
    expect(lunge.target).toEqual({ kind: "time", seconds: 90 });
  });

  it("leaves out a zero-length warm-up", () => {
    const plan = fromTemplate(templateById("run_tempo")!, "run", newId, { warm: 0 });
    expect(plan.steps[0].kind).toBe("work");
  });

  it("swim distances wait for a tap (no GPS in a pool)", () => {
    const plan = fromTemplate(templateById("swim_sets")!, "swim", newId);
    expect(position(plan.steps, advance(plan.steps, start, 3600, null), 3600, null).left).toEqual({ kind: "tap" });
  });
});
