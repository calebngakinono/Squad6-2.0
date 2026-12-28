import { describe, expect, it } from "vitest";
import { ACCESS, alternativesFor, canDo, exerciseById, EXERCISES, needsLine, type Access } from "./library";
import { avoidedBy, avoidedIds, buildItem, EXERCISE_RANGE, FOCUSES, focusById, levelFromHistory, prescribe, suggestWorkout, type BuildContext } from "./templates";
import { estimateMinutes } from "./plan";

const kit = (a: Access) => ACCESS.find((x) => x.value === a)!.equipment;

let n = 0;
const ctx = (over: Partial<BuildContext> = {}): BuildContext => ({ level: "intermediate", unit: "kg", history: new Map(), newId: () => `id${n++}`, ...over });

describe("exercise library", () => {
  it("has unique ids and names", () => {
    expect(new Set(EXERCISES.map((e) => e.id)).size).toBe(EXERCISES.length);
    expect(new Set(EXERCISES.map((e) => e.name.toLowerCase())).size).toBe(EXERCISES.length);
  });

  it("only offers what your equipment allows", () => {
    expect(canDo(exerciseById("back_squat")!, kit("dumbbells"))).toBe(false);
    expect(canDo(exerciseById("goblet_squat")!, kit("dumbbells"))).toBe(true);
    expect(canDo(exerciseById("push_up")!, kit("bodyweight"))).toBe(true);
  });

  it("suggests swaps for the same movement first, then the same muscle", () => {
    const alts = alternativesFor(exerciseById("bench_press")!, kit("dumbbells"));
    expect(alts[0].pattern).toBe("horizontal_push");
    expect(alts.every((e) => canDo(e, kit("dumbbells")))).toBe(true);
    expect(alts.map((e) => e.id)).not.toContain("bench_press");
  });

  it("names the equipment of every exercise", () => {
    expect(needsLine(exerciseById("bench_press")!)).toBe("Barbell and bench");
    expect(needsLine(exerciseById("pull_up")!)).toBe("Pull-up bar");
    expect(needsLine(exerciseById("push_up")!)).toBe("No equipment");
    for (const e of EXERCISES) expect(needsLine(e), e.name).toMatch(/^[A-Z][a-z -]+( and [a-z -]+)?$/);
  });
});

describe("suggested workouts", () => {
  it("builds a complete leg day in a gym, big lift first", () => {
    const plan = suggestWorkout(focusById("legs")!, kit("gym"), ctx());
    expect(plan.items.map((i) => i.name)).toEqual(["Back squat", "Romanian deadlift", "Bulgarian split squat", "Leg curl", "Standing calf raise"]);
    expect(plan.items[0].sets).toHaveLength(4);
    expect(plan.items[0].target).toEqual([6, 10]);
    expect(plan.items[4].target).toEqual([10, 15]);
  });

  it("never needs equipment the person doesn't have", () => {
    for (const access of ["gym", "dumbbells", "bodyweight"] as const) {
      for (const focus of FOCUSES) {
        const plan = suggestWorkout(focus, kit(access), ctx());
        expect(plan.items.length, `${focus.id} with ${access}`).toBeGreaterThanOrEqual(3);
        for (const item of plan.items) expect(canDo(exerciseById(item.exerciseId)!, kit(access))).toBe(true);
        expect(new Set(plan.items.map((i) => i.exerciseId)).size).toBe(plan.items.length); // no repeats
      }
    }
  });

  it("gives beginners easier exercises and less volume", () => {
    const plan = suggestWorkout(focusById("legs")!, kit("gym"), ctx({ level: "beginner" }));
    expect(plan.items[0].name).toBe("Goblet squat"); // the back squat is an intermediate lift
    expect(plan.items.length).toBeLessThanOrEqual(6);
    expect(plan.items[0].sets).toHaveLength(3);
    const pull = suggestWorkout(focusById("pull")!, kit("gym"), ctx({ level: "beginner" }));
    expect(pull.items[0].name).toBe("Lat pulldown"); // not pull-ups
  });

  it("prefers an exercise the person already does", () => {
    const history = new Map([["dumbbell bench press", { at: 1, sets: [{ reps: 8, seconds: null, weightKg: 30 }] }]]);
    const plan = suggestWorkout(focusById("chest")!, kit("gym"), ctx({ history }));
    expect(plan.items[0].name).toBe("Dumbbell bench press");
  });

  it("uses timed holds for planks", () => {
    const plan = suggestWorkout(focusById("core")!, kit("bodyweight"), ctx());
    const plank = plan.items.find((i) => i.name === "Plank")!;
    expect(plank.measure).toBe("time");
    expect(plank.sets[0].seconds).toBe(30);
    expect(plank.sets[0].reps).toBeNull();
    expect(plank.loaded).toBe(false);
  });

  it("prescribes fewer reps for hard bodyweight moves", () => {
    expect(prescribe(exerciseById("pull_up")!, "main", "beginner").target).toEqual([3, 6]);
    expect(prescribe(exerciseById("pull_up")!, "main", "advanced").target).toEqual([6, 10]);
  });
});

describe("goals and levels", () => {
  const bench = exerciseById("bench_press")!;

  it("uses moderate reps for muscle and general fitness", () => {
    expect(prescribe(bench, "main", "intermediate", "muscle")).toEqual({ sets: 4, target: [6, 10], restS: 150 });
    expect(prescribe(bench, "main", "intermediate", "general").target).toEqual([8, 12]);
  });

  it("goes heavier with fewer reps and longer rest on the big lifts for strength", () => {
    expect(prescribe(bench, "main", "advanced", "strength")).toEqual({ sets: 5, target: [3, 5], restS: 180 });
    expect(prescribe(bench, "main", "beginner", "strength").target).toEqual([5, 8]);
    // Bodyweight moves are dosed by the ladder, not the goal.
    expect(prescribe(exerciseById("push_up")!, "main", "intermediate", "strength")).toEqual(prescribe(exerciseById("push_up")!, "main", "intermediate"));
  });

  it("keeps rest short for fat loss, and hard bodyweight moves low-rep whatever the goal", () => {
    expect(prescribe(bench, "main", "intermediate", "fat_loss").restS).toBeLessThan(prescribe(bench, "main", "intermediate").restS);
    expect(prescribe(exerciseById("pull_up")!, "main", "beginner", "fat_loss").target).toEqual([3, 6]);
  });

  it("adds sets with experience", () => {
    expect([prescribe(bench, "main", "beginner").sets, prescribe(bench, "main", "intermediate").sets, prescribe(bench, "main", "advanced").sets]).toEqual([3, 4, 5]);
  });

  it("flows into suggested workouts through the build context", () => {
    const plan = suggestWorkout(focusById("legs")!, kit("gym"), ctx({ goal: "strength", level: "advanced" }));
    expect(plan.items[0].name).toBe("Back squat");
    expect(plan.items[0].target).toEqual([3, 5]);
    expect(plan.items[0].sets).toHaveLength(5);
  });
});

describe("session size", () => {
  it("stays inside each level's exercise range and fits the minutes", () => {
    for (const level of ["beginner", "intermediate", "advanced"] as const) {
      const [min, max] = EXERCISE_RANGE[level];
      for (const minutes of [30, 45, 60, 75, 90]) {
        const plan = suggestWorkout(focusById("full")!, kit("gym"), ctx({ level }), minutes);
        expect(plan.items.length, `${level} ${minutes}`).toBeLessThanOrEqual(max);
        expect(plan.items.length, `${level} ${minutes}`).toBeGreaterThanOrEqual(Math.min(min, focusById("full")!.slots.length));
      }
    }
  });

  it("gives a longer session more exercises", () => {
    const short = suggestWorkout(focusById("upper")!, kit("gym"), ctx({ level: "advanced" }), 30);
    const long = suggestWorkout(focusById("upper")!, kit("gym"), ctx({ level: "advanced" }), 90);
    expect(long.items.length).toBeGreaterThanOrEqual(short.items.length);
    expect(estimateMinutes(long)).toBeLessThanOrEqual(90);
  });
});

describe("limitations", () => {
  it("only names exercises that exist", () => {
    for (const id of avoidedIds()) expect(exerciseById(id), id).toBeDefined();
  });

  it("leaves out what loads the joint and keeps the session", () => {
    const plan = suggestWorkout(focusById("push")!, kit("gym"), ctx({ limitations: ["shoulder"] }));
    expect(plan.items.some((i) => avoidedBy({ id: i.exerciseId! }, ["shoulder"]))).toBe(false);
    expect(plan.items.length).toBeGreaterThanOrEqual(4);
    const legs = suggestWorkout(focusById("legs")!, kit("gym"), ctx({ limitations: ["lower_back"] }));
    expect(legs.items.map((i) => i.exerciseId)).not.toContain("back_squat");
  });
});

describe("weights from last time", () => {
  const bench = exerciseById("bench_press")!;

  it("leaves the weight empty with no history (nothing invented)", () => {
    const item = buildItem(bench, "main", ctx());
    expect(item.sets.every((s) => s.weightKg === null)).toBe(true);
    expect(item.sets[0].reps).toBe(6);
  });

  it("repeats last time's weight and reps when the range wasn't topped", () => {
    const history = new Map([["bench press", { at: 1, sets: [{ reps: 8, seconds: null, weightKg: 60 }, { reps: 7, seconds: null, weightKg: 60 }] }]]);
    const item = buildItem(bench, "main", ctx({ history }));
    expect(item.progressed).toBe(false);
    expect(item.sets.map((s) => [s.weightKg, s.reps])).toEqual([[60, 8], [60, 7], [60, 7], [60, 7]]);
  });

  it("moves up one step when every set reached the top of the range", () => {
    const top = { reps: 10, seconds: null, weightKg: 60 };
    const history = new Map([["bench press", { at: 1, sets: [top, top, top, top] }]]);
    const item = buildItem(bench, "main", ctx({ history }));
    expect(item.progressed).toBe(true);
    expect(item.sets[0]).toMatchObject({ weightKg: 62.5, reps: 6 });
  });

  it("steps in pounds for people who lift in pounds", () => {
    const top = { reps: 10, seconds: null, weightKg: 61.2 }; // 135 lb
    const history = new Map([["bench press", { at: 1, sets: [top, top, top, top] }]]);
    expect(buildItem(bench, "main", ctx({ history, unit: "lb" })).sets[0].weightKg).toBe(63.5); // 140 lb
  });
});

describe("level", () => {
  it("counts as intermediate after three strength workouts when the setup didn't say", () => {
    expect(levelFromHistory(2)).toBe("beginner");
    expect(levelFromHistory(3)).toBe("intermediate");
  });
});
