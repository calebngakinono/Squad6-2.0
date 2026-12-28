import { describe, expect, it } from "vitest";
import { acrossOf, cupIn, heightsOf, rangeOf } from "./range";

const space = { width: 400, feet: 260, room: 180 };
const fall = heightsOf([2, 3, 4, 3, 5, 4, 2, 0, 3, 4, 5, 6, 4, 1]);
const summit = (m: { y: number }) => space.feet - m.y;

describe("the weeks of a season as mountains", () => {
  it("are measured by the best one, or by three workouts", () => {
    // The same as on the server (season_recaps.test.sql).
    expect(heightsOf([0, 3, 0, 1])).toEqual([0, 100, 0, 33]);
    expect(heightsOf([4, 1])).toEqual([100, 25]);
    expect(heightsOf([1])).toEqual([33]);
    expect(heightsOf([])).toEqual([]);
  });

  it("have one for each week with a workout, higher for more of them", () => {
    const { mountains } = rangeOf(fall, 14, space)!;
    expect(mountains.map((m) => m.index).sort((a, b) => a - b)).toEqual([0, 1, 2, 3, 4, 5, 6, 8, 9, 10, 11, 12, 13]);
    const of = (week: number) => summit(mountains.find((m) => m.index === week)!);
    expect(of(11)).toBeGreaterThan(of(10));
    expect(of(10)).toBeCloseTo(of(4));
    expect(of(0)).toBeGreaterThan(of(13));
  });

  it("stand from back to front, so a low one isn't hidden", () => {
    const heights = rangeOf(fall, 14, space)!.mountains.map(summit);
    expect(heights).toEqual([...heights].sort((a, b) => b - a));
  });

  it("have the sun behind the best week, the last of several, and are lit from its side", () => {
    const { mountains, sun } = rangeOf(heightsOf([1, 4, 2, 4, 3, 1]), 13, space)!;
    expect(sun.x).toBeCloseTo(acrossOf(400, 3.5 / 13));
    expect(mountains.filter((m) => m.scaleX < 0).map((m) => m.index).sort()).toEqual([4, 5]);
  });

  it("keep the sun on the page and under the words", () => {
    for (const heights of [[100], [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 33, 100], fall]) {
      const { sun } = rangeOf(heights, 14, space)!;
      expect(sun.x - sun.r).toBeGreaterThan(0);
      expect(sun.x + sun.r).toBeLessThan(400);
      expect(sun.y - sun.r).toBeGreaterThanOrEqual(space.feet - space.room);
    }
  });

  it("leave open land for what is still to come", () => {
    const { mountains } = rangeOf(heightsOf([1, 3, 4, 2]), 13, space)!;
    const ends = mountains.map((m) => Math.max(m.x, m.x + 120 * m.scaleX));
    expect(Math.max(...ends)).toBeLessThan(240);
  });

  it("don't make a single workout look like the best week there can be", () => {
    const height = (weeks: number[]) => summit(rangeOf(heightsOf(weeks), 13, space)!.mountains[0]);
    expect(height([1])).toBeLessThan(height([2]));
    expect(height([2])).toBeLessThan(height([3]));
    expect(height([3])).toBeCloseTo(height([7]));
  });

  it("are not there without a workout, and neither is the sun", () => {
    expect(rangeOf([0, 0, 0], 13, space)).toBeNull();
    expect(rangeOf([], 13, space)).toBeNull();
  });
});

describe("a cup in front of them", () => {
  it("stands where the sun is not, with its light from there", () => {
    const left = cupIn(space, 300), right = cupIn(space, 100);
    expect(left.left + left.width / 2).toBeLessThan(200);
    expect(right.left + right.width / 2).toBeGreaterThan(200);
    expect([left.mirrored, right.mirrored]).toEqual([true, false]);
  });

  it("is smaller where there is less room, on the same ground", () => {
    const large = cupIn(space, 300), small = cupIn({ ...space, room: 92 }, 300);
    const foot = (cup: typeof large) => cup.top + cup.width * (104 / 120);
    expect(small.width).toBeLessThan(large.width);
    expect(foot(small)).toBeCloseTo(foot(large));
  });
});
