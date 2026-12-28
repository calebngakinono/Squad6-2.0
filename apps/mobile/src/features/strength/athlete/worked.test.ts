import { STRENGTH_LIMITATIONS, STRENGTH_PRIORITIES } from "@squad-six/shared";
import { describe, expect, it } from "vitest";
import { exerciseById, EXERCISES, MUSCLE_LABEL, type Muscle } from "../library";
import { ATHLETE_BOX, ATHLETE_PARTS } from "./paths";
import { AREA_POINTS, CLOSE_UP, closeUpBelow, closeUpFor, cropFor, JOINT_POINTS, litParts, nearest, workedBy, workedLine, worksLine } from "./worked";

const share = (x: number, y: number) => ({ x: x / ATHLETE_BOX.width, y: y / ATHLETE_BOX.height });

describe("what lights up", () => {
  it("tells the muscle an exercise trains from the ones that help", () => {
    expect(workedBy([exerciseById("bench_press")])).toEqual({ chest: "main", triceps: "also", shoulders: "also" });
  });

  it("says the same in words, for people who can't see it", () => {
    expect(workedLine(workedBy([exerciseById("bench_press"), exerciseById("back_squat"), exerciseById("barbell_row")]))).toBe("Trains chest, back and quads.");
    expect(workedLine({})).toBe("");
    expect(worksLine(exerciseById("bench_press")!.muscles)).toBe("Trains chest. Triceps and shoulders help.");
    expect(worksLine(exerciseById("front_squat")!.muscles)).toBe("Trains quads. Core helps.");
    expect(worksLine(exerciseById("back_squat")!.muscles)).toBe("Trains quads. Glutes help.");
    expect(worksLine(exerciseById("db_curl")!.muscles)).toBe("Trains biceps.");
    expect(worksLine([])).toBe("");
  });

  it("counts a muscle as trained when any exercise is for it, whatever the order", () => {
    const bench = exerciseById("bench_press");
    const pushdown = exerciseById("triceps_pushdown");
    expect(workedBy([bench, pushdown]).triceps).toBe("main");
    expect(workedBy([pushdown, bench]).triceps).toBe("main");
  });

  it("leaves out what someone typed in themselves", () => {
    expect(workedBy([undefined])).toEqual({});
  });

  it("has a part of the drawing for every muscle in the library", () => {
    for (const m of Object.keys(MUSCLE_LABEL) as Muscle[]) expect(Object.keys(litParts({ [m]: "main" })).length).toBeGreaterThan(0);
    expect(litParts({ back: "also" })).toEqual({ back: "also", lower_back: "also" });
  });

  it("covers the whole drawing between them", () => {
    const all = litParts(workedBy(EXERCISES));
    expect(Object.keys(all).sort()).toEqual(Object.keys(ATHLETE_PARTS).sort());
  });
});

describe("the pictures of an exercise", () => {
  const inside = ({ x, y, width, height }: { x: number; y: number; width: number; height: number }) =>
    x >= 0 && y >= 0 && x + width <= ATHLETE_BOX.width && y + height <= ATHLETE_BOX.height;

  it("stay inside the drawing", () => {
    for (const m of Object.keys(MUSCLE_LABEL) as Muscle[]) {
      const { x, y, size } = cropFor(m);
      expect(inside({ x, y, width: size, height: size }), m).toBe(true);
      expect(inside(closeUpFor(m)), m).toBe(true);
    }
  });

  it("fit below a header that lies over their top", () => {
    const frame = { width: 393, height: 286, top: 103 };
    for (const m of [undefined, ...(Object.keys(MUSCLE_LABEL) as Muscle[])]) {
      const muscle = closeUpFor(m);
      const shown = closeUpBelow(frame, m);
      const scale = frame.width / shown.width;
      expect(shown.width / shown.height, m).toBeCloseTo(frame.width / frame.height);
      expect((muscle.y - shown.y) * scale, m).toBeGreaterThanOrEqual(frame.top - 0.01);
      expect((muscle.y + muscle.height - shown.y) * scale, m).toBeLessThanOrEqual(frame.height + 0.01);
      expect(shown.x, m).toBeLessThanOrEqual(muscle.x + 0.01);
      expect(shown.x + shown.width, m).toBeGreaterThanOrEqual(muscle.x + muscle.width - 0.01);
    }
  });

  it("have the shape of the video that plays over them", () => {
    for (const m of [undefined, ...(Object.keys(MUSCLE_LABEL) as Muscle[])]) expect(closeUpFor(m).width / closeUpFor(m).height).toBeCloseTo(CLOSE_UP);
  });
});

describe("tapping the athlete", () => {
  it("offers every area and joint the setup asks about", () => {
    expect(Object.keys(AREA_POINTS).sort()).toEqual([...STRENGTH_PRIORITIES].sort());
    expect(Object.keys(JOINT_POINTS).sort()).toEqual([...STRENGTH_LIMITATIONS].sort());
  });

  it("picks the area under the finger", () => {
    expect(nearest(AREA_POINTS, share(220, 240))).toBe("chest");
    expect(nearest(AREA_POINTS, share(310, 270))).toBe("back");
    expect(nearest(AREA_POINTS, share(310, 480))).toBe("glutes");
    expect(nearest(AREA_POINTS, share(200, 560))).toBe("legs");
    expect(nearest(JOINT_POINTS, share(330, 700))).toBe("knee");
  });

  it("ignores a tap next to the body", () => {
    expect(nearest(AREA_POINTS, share(20, 20))).toBeNull();
    expect(nearest(JOINT_POINTS, share(500, 980))).toBeNull();
  });
});
