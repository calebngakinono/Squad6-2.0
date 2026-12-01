import { describe, expect, it } from "vitest";
import { exerciseById } from "./library";
import { videoExerciseIds, videoFor, wgerPage } from "./videos";

describe("exercise videos", () => {
  it("only point at exercises in the library, on wger.de over https, with credit", () => {
    expect(videoExerciseIds().length).toBeGreaterThanOrEqual(35);
    for (const id of videoExerciseIds()) {
      expect(exerciseById(id), id).toBeDefined();
      const v = videoFor(id)!;
      expect(v.url).toMatch(/^https:\/\/wger\.de\/media\/exercise-video\/\d+\/[\w-]+\.mp4$/i);
      expect(v.author).toBeTruthy();
      expect(wgerPage(v)).toBe(`https://wger.de/en/exercise/${v.wgerExercise}/view/`);
    }
  });

  it("has none for exercises without a good match (they fall back to a search)", () => {
    expect(videoFor("plank")).toBeUndefined();
    expect(videoFor(null)).toBeUndefined();
  });
});
