import { describe, expect, it } from "vitest";
import { EXERCISES } from "./library";
import { sameName, searchExercises } from "./search";

const found = (q: string) => searchExercises(q).map((e) => e.name);

describe("searching exercises", () => {
  it("finds a name however it is typed", () => {
    for (const q of ["push up", "pushup", "Push-Up", "push ups", "pushups", " push  up "]) expect(found(q)[0], q).toBe("Push-up");
    for (const q of ["pull up", "pullup", "pull ups"]) expect(found(q)[0], q).toBe("Pull-up");
    expect(found("step up")[0]).toBe("Step-up");
    expect(found("l sit")[0]).toBe("L-sit");
    expect(found("lat pull down")[0]).toBe("Lat pulldown");
    expect(found("farmers")[0]).toBe("Farmer's carry");
    expect(found("lunges")[0]).toMatch(/lunge$/);
  });

  it("takes the words in any order", () => {
    expect(found("dumbbell bench press")[0]).toBe("Dumbbell bench press");
    expect(found("bench dumbbell")[0]).toBe("Dumbbell bench press");
    expect(found("curl leg")).toContain("Leg curl");
  });

  it("knows what people call them in the gym", () => {
    expect(found("rdl")).toEqual(expect.arrayContaining(["Romanian deadlift", "Dumbbell Romanian deadlift", "Single-leg Romanian deadlift"]));
    expect(found("db row")[0]).toBe("One-arm dumbbell row");
    expect(found("ohp")[0]).toBe("Overhead press");
    expect(found("military press")[0]).toBe("Overhead press");
    expect(found("press up")).toContain("Push-up");
    expect(found("bss")).toContain("Bulgarian split squat");
  });

  it("finds muscles by the names people use", () => {
    const muscles = (q: string) => new Set(searchExercises(q).slice(0, 5).flatMap((e) => e.muscles));
    expect(muscles("abs")).toContain("core");
    expect(muscles("lats")).toContain("back");
    for (const e of searchExercises("legs").slice(0, 8)) expect(["quads", "hamstrings", "glutes", "calves"], e.name).toEqual(expect.arrayContaining([e.muscles[0]]));
    expect(found("calv")).toContain("Calf raise");
  });

  it("puts names before muscles and equipment", () => {
    const chest = found("chest");
    expect(chest.slice(0, 2).every((n) => n.toLowerCase().includes("chest"))).toBe(true);
    expect(chest).toContain("Bench press");
    expect(found("cable")[0].toLowerCase()).toContain("cable");
    expect(found("cable")).toContain("Face pull");
  });

  it("finds nothing for something else, and everything for nothing", () => {
    expect(found("zumba")).toEqual([]);
    expect(found("bench zumba")).toEqual([]);
    expect(found("  ")).toHaveLength(EXERCISES.length);
  });

  it("sees the same exercise in two spellings, so nobody makes it twice", () => {
    expect(sameName("push up", "Push-up")).toBe(true);
    expect(sameName("Farmers carry", "Farmer's carry")).toBe(true);
    expect(sameName("Push-up", "Push-ups")).toBe(false);
    expect(sameName("Жим лёжа", "Тяга")).toBe(false);
  });
});
