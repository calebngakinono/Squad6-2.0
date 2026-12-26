import { describe, expect, it } from "vitest";
import { lakeOf } from "@/components/lantern-line";
import { climbOf } from "./climb-line";

const page = { width: 402, header: 106 };

describe("the week's mountains", () => {
  it("get higher from level to level and stay under the header", () => {
    for (const width of [360, 402, 430]) {
      const { peaks, floor } = climbOf(3, { width, header: 106 });
      expect(peaks.map((p) => p.height)).toEqual([...peaks.map((p) => p.height)].sort((a, b) => a - b));
      for (const p of peaks) {
        expect(p.y).toBeGreaterThanOrEqual(106);
        expect(p.y + p.height).toBe(floor);
      }
    }
  });

  it("stand over their names, which share the width equally", () => {
    const { peaks } = climbOf(3, page);
    peaks.forEach((p, i) => expect(Math.abs(p.x + p.width / 2 - (page.width * (i + 0.5)) / 3)).toBeLessThanOrEqual(1));
  });

  it("are as many as the server has levels, also none and more than there are drawings", () => {
    expect(climbOf(0, page).peaks).toEqual([]);
    expect(climbOf(1, page).peaks[0].y).toBe(110);
    expect(climbOf(6, page).peaks).toHaveLength(6);
  });

  it("leave the words where the squad's picture has them", () => {
    for (const width of [360, 402, 430]) expect(climbOf(3, { width, header: 106 }).words).toBe(lakeOf(6, { width, header: 106 }).bank);
  });
});
