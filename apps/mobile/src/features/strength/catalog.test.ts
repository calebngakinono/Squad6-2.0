import { describe, expect, it } from "vitest";
import { catalogReport, topStep } from "./catalog";
import { formGuide } from "./form";
import { BODYWEIGHT_EQUIPMENT, EXERCISES, FAMILY_LABEL, familySteps, type Family } from "./library";
import { videoExerciseIds, videoFor } from "./videos";

const FAMILIES = Object.keys(FAMILY_LABEL) as Family[];

describe("exercise catalog", () => {
  it("has unique ids and names", () => {
    expect(new Set(EXERCISES.map((e) => e.id)).size).toBe(EXERCISES.length);
    expect(new Set(EXERCISES.map((e) => e.name.toLowerCase())).size).toBe(EXERCISES.length);
  });

  it("gives every exercise steps and common mistakes", () => {
    for (const e of EXERCISES) {
      const g = formGuide(e);
      expect(g.steps.length, e.id).toBeGreaterThanOrEqual(2);
      expect(g.mistakes.length, e.id).toBeGreaterThanOrEqual(1);
    }
  });

  it("only links videos from the licensed manifest, each to its wger.de original", () => {
    for (const id of videoExerciseIds()) {
      const v = videoFor(id)!;
      expect(EXERCISES.some((e) => e.id === id), id).toBe(true);
      expect(v.source, id).toMatch(new RegExp(`^https://wger\\.de/media/exercise-video/${v.wgerExercise}/[0-9a-f-]+\\.(mp4|MP4)$`));
      expect(v.author.trim(), id).not.toBe("");
    }
  });

  it("numbers every ladder from 1 with no gaps, easiest needing the least", () => {
    for (const f of FAMILIES) {
      const steps = [...new Set(familySteps(f).map((e) => e.progression!.step))];
      expect(steps, f).toEqual(steps.map((_, i) => i + 1));
    }
  });

  it("starts every ladder except pull-ups with something anyone can do at home", () => {
    for (const f of FAMILIES.filter((f) => f !== "pull_up")) expect(topStep(f, []), f).toBeGreaterThan(0);
    expect(topStep("pull_up", []), "a pull-up needs a bar").toBe(0);
  });

  it("uses every piece of bodyweight equipment someone can tick", () => {
    for (const q of BODYWEIGHT_EQUIPMENT) expect(EXERCISES.some((e) => e.equipment.includes(q)), q).toBe(true);
  });

  it("only lets a weight be entered on a bodyweight move when the vest is what adds it", () => {
    for (const e of EXERCISES.filter((e) => e.progression && e.loaded)) expect(e.equipment, e.id).toContain("vest");
  });

  it("keeps docs/exercise-catalog.md up to date (pnpm exec vitest run catalog -u rewrites it)", async () => {
    await expect(catalogReport()).toMatchFileSnapshot("../../../../../docs/exercise-catalog.md");
  });
});
