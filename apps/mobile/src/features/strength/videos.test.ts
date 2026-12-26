import { describe, expect, it } from "vitest";
import { exerciseById } from "./library";
import { hostedPath, videoExerciseIds, videoFor, videoSources, wgerPage } from "./videos";

describe("exercise videos", () => {
  it("only point at exercises in the library, with an https wger.de original and credit", () => {
    expect(videoExerciseIds().length).toBeGreaterThanOrEqual(35);
    for (const id of videoExerciseIds()) {
      expect(exerciseById(id), id).toBeDefined();
      const v = videoFor(id)!;
      expect(v.source).toMatch(/^https:\/\/wger\.de\/media\/exercise-video\/\d+\/[\w-]+\.mp4$/i);
      expect(v.author).toBeTruthy();
      expect(wgerPage(v)).toBe(`https://wger.de/en/exercise/${v.wgerExercise}/view/`);
    }
  });

  it("plays our copy first, then falls back to the original", () => {
    const v = { ...videoFor("bench_press")!, hostedMb: 0.3 };
    expect(videoSources(v, "https://x.supabase.co/").map((s) => s.url)).toEqual([
      `https://x.supabase.co/storage/v1/object/public/exercise-videos/${hostedPath("bench_press")}`,
      v.source,
    ]);
    expect(videoSources({ ...v, hostedMb: null }, "https://x.supabase.co").map((s) => s.url)).toEqual([v.source]);
  });

  it("versions our file names so a new encoding is never served from an old cache", () => {
    expect(hostedPath("bench_press")).toMatch(/^bench_press\.v\d+\.mp4$/);
  });

  it("has none for exercises without a good match (they show the muscles instead)", () => {
    expect(videoFor("plank")).toBeUndefined();
    expect(videoFor(null)).toBeUndefined();
  });

  // wger.de calls it just "Romanian Deadlift", but the person in it is lifting dumbbells.
  it("shows the Romanian deadlift with dumbbells on the dumbbell version, not on the barbell one", () => {
    expect(videoFor("db_romanian_deadlift")?.wgerExercise).toBe(507);
    expect(videoFor("romanian_deadlift")).toBeUndefined();
  });
});
