import { describe, expect, it } from "vitest";
import { HALF, lakeOf } from "./lantern-line";

const header = 106;
/** A lantern's paper is 28 units wide and ends 43 below the cord. */
const PAPER = { half: 14, low: 43 };

describe("a squad's line of lanterns", () => {
  it("has room for everybody, on every phone", () => {
    for (const width of [320, 360, 402, 430])
      for (const places of [1, 2, 3, 4, 5, 6]) {
        const { lamps, k, top } = lakeOf(places, { width, header });
        expect(lamps).toHaveLength(places);
        expect(lamps[0].x - HALF.lantern * k).toBeGreaterThan(0);
        expect(lamps[places - 1].x + HALF.lantern * k).toBeLessThan(width);
        lamps.slice(1).forEach((lamp, i) => expect(lamp.x - lamps[i].x).toBeGreaterThan(2 * HALF.lantern * k));
        for (const { y } of lamps) expect(y).toBeGreaterThan(top);
      }
  });

  it("hangs over the water, and the words begin below it", () => {
    const { lamps, k, shore, bank } = lakeOf(6, { width: 402, header });
    for (const { y } of lamps) expect(y + PAPER.low * k).toBeLessThan(shore);
    expect(bank).toBeGreaterThan(shore);
  });

  it("leaves the sun free between the two lamps in the middle", () => {
    for (const width of [360, 402, 430]) {
      const { lamps, k, sun, shore } = lakeOf(6, { width, header });
      for (const lamp of lamps) {
        // The nearest point of the lantern's paper to the middle of the sun.
        const x = Math.max(lamp.x - PAPER.half * k, Math.min(sun.x, lamp.x + PAPER.half * k));
        const y = Math.min(sun.y, lamp.y + PAPER.low * k);
        expect(Math.hypot(x - sun.x, y - sun.y)).toBeGreaterThan(sun.r);
      }
      expect(sun.y + sun.r).toBeGreaterThan(shore);
    }
  });
});
