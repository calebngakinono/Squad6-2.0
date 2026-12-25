import { describe, expect, it } from "vitest";
import { lightPath, rangeOf, SHAPES, type Climb } from "./mountains";

const box = { width: 393, floor: 254, tall: 70 };
const climbs = (...sets: number[]): Climb[] => sets.map((n) => ({ sets: n, done: 0 }));
const byIndex = (list: readonly Climb[]) => rangeOf(list, box).sort((a, b) => a.index - b.index);

describe("the mountains of a workout", () => {
  it("stand on the ground, one for each exercise, from left to right in the order of the plan", () => {
    for (const n of [1, 2, 6, 12, 20]) {
      const range = byIndex(climbs(...Array.from({ length: n }, () => 3)));
      expect(range.map((m) => m.index)).toEqual([...Array(n).keys()]);
      const middles = range.map((m) => m.x + 60 * m.scaleX);
      expect(middles).toEqual([...middles].sort((a, b) => a - b));
      for (const m of range) {
        expect(m.y + 100 * m.scaleY).toBeCloseTo(box.floor);
        expect(100 * m.scaleY).toBeLessThanOrEqual(box.tall);
        expect(m.shape).toBeLessThan(SHAPES);
      }
    }
  });

  it("are higher the more sets there are, and fit however many there are", () => {
    const [two, four, eight] = byIndex([{ sets: 2, done: 0 }, { sets: 4, done: 0 }, { sets: 8, done: 0 }]);
    expect(two.scaleY).toBeLessThan(four.scaleY);
    expect(four.scaleY).toBeLessThan(eight.scaleY);
    expect(100 * eight.scaleY).toBeLessThanOrEqual(box.tall);
  });

  it("are listed from back to front, the lower ones in front", () => {
    const heights = rangeOf(climbs(2, 5, 3, 4), box).map((m) => m.scaleY);
    expect(heights).toEqual([...heights].sort((a, b) => b - a));
  });

  it("are lit as far down as sets are logged", () => {
    const range = byIndex([{ sets: 4, done: 1 }, { sets: 3, done: 3 }, { sets: 0, done: 0 }, { sets: 2, done: 5 }]);
    expect(range.map((m) => m.light)).toEqual([0.25, 1, 0, 1]);
  });

  it("have nothing to show without exercises", () => expect(rangeOf([], box)).toEqual([]));
});

describe("the light on a mountain", () => {
  const heights = (d: string) => [...d.matchAll(/-?[\d.]+ (-?[\d.]+)/g)].map((m) => Number(m[1]));

  it("covers all of it when every set is done", () => {
    const y = heights(lightPath(1));
    expect(Math.min(...y)).toBeLessThan(0);
    expect(Math.max(...y)).toBeGreaterThan(100);
  });

  it("comes further down with every set, and never back up", () => {
    const low = (to: number) => heights(lightPath(to)).slice(2);
    const [first, second] = [low(0.25), low(0.5)];
    expect(first).toHaveLength(second.length);
    first.forEach((y, i) => expect(second[i] - y).toBeCloseTo(25));
  });
});
