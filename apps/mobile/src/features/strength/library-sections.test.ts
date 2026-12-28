import { describe, expect, it } from "vitest";
import { ACCESS, exerciseById, EXERCISES } from "./library";
import { librarySections, type SectionInput } from "./library-sections";

const gym = ACCESS.find((a) => a.value === "gym")!.equipment;
const base: SectionInput = { query: "", muscle: null, anyKit: false, kit: gym, hurt: [], lately: [], own: [], swapFrom: null };
const sections = (p: Partial<SectionInput> = {}) => librarySections({ ...base, ...p });
const titles = (p: Partial<SectionInput> = {}) => sections(p).sections.map((s) => s.title);
const names = (p: Partial<SectionInput>, k = 0) => sections(p).sections[k].data.map((d) => d.name);

describe("the exercise library, in sections", () => {
  it("lists every exercise once, under the muscle it trains most", () => {
    const all = sections({ anyKit: true, kit: [] }).sections;
    expect(all.map((s) => s.title)).toEqual(["Chest", "Back", "Shoulders", "Biceps", "Triceps", "Quads", "Hamstrings", "Glutes", "Calves", "Core"]);
    expect(all.flatMap((s) => s.data).length).toBe(EXERCISES.length);
    for (const s of all) for (const d of s.data) expect(d.exercise!.muscles[0], d.name).toBe(s.key);
  });

  it("shows only what their equipment allows, and says how many that leaves out", () => {
    const none = sections({ kit: [] });
    expect(none.sections.flatMap((s) => s.data).every((d) => d.exercise!.equipment.length === 0)).toBe(true);
    expect(none.hidden).toBe(EXERCISES.length - none.sections.flatMap((s) => s.data).length);
    expect(sections({ anyKit: true, kit: [] }).hidden).toBe(0);
  });

  it("starts with what they did lately and what they made", () => {
    const lately = [{ name: "Bench press", sets: [] }, { name: "Sled push", sets: [] }];
    const p = { lately, own: [{ name: "Sled push", measure: "reps" as const }, { name: "Tyre flip", measure: "reps" as const }] };
    expect(titles(p).slice(0, 3)).toEqual(["Done lately", "Made by you", "Chest"]);
    expect(names(p)).toEqual(["Bench press", "Sled push"]);
    expect(sections(p).sections[0].data[0].exercise?.id).toBe("bench_press");
    expect(sections(p).sections[0].data[1].exercise).toBeUndefined();
  });

  it("for one muscle: what trains it, then what also works it", () => {
    expect(titles({ muscle: "triceps", lately: [{ name: "Bench press", sets: [] }] })).toEqual(["Triceps", "Also work your triceps"]);
    expect(names({ muscle: "triceps" }, 0)).toContain("Triceps pushdown");
    expect(names({ muscle: "triceps" }, 1)).toContain("Bench press");
  });

  it("for a swap: the closest ones first, never one that hurt", () => {
    const swapFrom = exerciseById("incline_bench_press")!;
    const p = { swapFrom, lately: [{ name: "Back squat", sets: [] }], hurt: ["incline_db_press"] };
    expect(titles(p)[0]).toBe("Closest matches");
    expect(titles(p)).not.toContain("Done lately");
    expect(titles(p)[1]).toBe("Chest");
    expect(names(p)).toHaveLength(5);
    expect(names(p)).not.toContain("Incline dumbbell press");
    expect(names(p)).not.toContain("Incline bench press");
    // Still in the list below, for someone who knows what they are doing.
    expect(names(p, 1)).toContain("Incline dumbbell press");
    expect(names({ swapFrom })[0]).toBe("Incline dumbbell press");
  });

  it("while searching: one list, best match first, with their own exercises", () => {
    const p = { query: "push up", kit: [], own: [{ name: "Push up on a ball", measure: "reps" as const }] };
    const s = sections(p);
    expect(s.sections).toHaveLength(1);
    expect(s.sections[0].title).toBeNull();
    expect(names(p)[0]).toBe("Push-up");
    expect(names(p)).toContain("Push up on a ball");
    // Ring push-ups need rings.
    expect(s.hidden).toBeGreaterThan(0);
    expect(s.create).toBeNull();
  });

  it("while searching with a muscle chosen: says what there is for the others", () => {
    const p = { query: "bench press", muscle: "back" as const, own: [{ name: "Bench press with chains", measure: "reps" as const }] };
    expect(sections(p).sections).toEqual([]);
    // Everything the search finds without the muscle, their own included.
    const all = names({ ...p, muscle: null });
    expect(all).toContain("Bench press with chains");
    expect(sections(p).elsewhere).toBe(all.length);
    expect(sections({ ...p, muscle: null }).elsewhere).toBe(0);
    const chest = sections({ ...p, muscle: "chest" });
    expect(chest.elsewhere).toBe(all.length - chest.sections[0].data.length);
  });

  it("offers to make an exercise only when there is no such one yet", () => {
    expect(sections({ query: "Sled push" }).create).toBe("Sled push");
    expect(sections({ query: " sled  push " }).create).toBe("Sled push");
    expect(sections({ query: "bench press" }).create).toBeNull();
    expect(sections({ query: "sled-push", own: [{ name: "Sled push", measure: "reps" }] }).create).toBeNull();
    expect(sections({ query: "" }).create).toBeNull();
    expect(sections({ query: "Sled push" }).sections).toEqual([]);
  });
});
