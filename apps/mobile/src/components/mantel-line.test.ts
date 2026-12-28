import { describe, expect, it } from "vitest";
import { mantelOf } from "./mantel-line";

const PHONES = [320, 360, 375, 402, 430, 480];
const SUNS = [0.688, 0.717, 0.725, 0.733];
/** One cup, two in a season, two seasons, all kinds of three, and more than fit. */
const WALLS = [[1], [2], [1, 1], [3], [2, 1], [1, 2], [1, 1, 1], [1, 1, 1, 1], [2, 1, 3, 1]];
const each = (check: (m: ReturnType<typeof mantelOf>, width: number, cups: number[]) => void) => {
  for (const width of PHONES) for (const sun of SUNS) for (const cups of WALLS) check(mantelOf(width, cups.map((n) => ({ cups: n, sun }))), width, cups);
};

describe("the mantel in a trophy cabinet", () => {
  it("fills the page with up to three cups, and shows with a cut off one that there are more", () => {
    each((m, width, cups) => {
      const count = cups.reduce((a, b) => a + b, 0);
      if (count <= 3) expect(m.total).toBeCloseTo(width);
      else {
        expect(m.total).toBeGreaterThan(width);
        const seen = width / m.pitch;
        expect(seen - Math.floor(seen)).toBeGreaterThan(0.3);
        expect(seen - Math.floor(seen)).toBeLessThan(0.6);
      }
    });
  });

  it("covers every part of the picture with a landscape", () => {
    each((m) => {
      const top = (i: number) => (i < 0 ? 0 : i >= m.cuts.length ? m.total : m.cuts[i][0]);
      const foot = (i: number) => (i < 0 ? 0 : i >= m.cuts.length ? m.total : m.cuts[i][1]);
      m.panels.forEach(({ land }, i) => {
        expect(land.left).toBeLessThanOrEqual(Math.max(0, foot(i - 1)) + 0.01);
        expect(land.left + land.width).toBeGreaterThanOrEqual(Math.min(m.total, Math.max(top(i), foot(i))) - 0.01);
        expect(land.height).toBeGreaterThanOrEqual(m.tall);
      });
    });
  });

  it("cuts along the same line that the windows have", () => {
    each((m) => {
      const turn = (m.lean * Math.PI) / 180;
      m.cuts.forEach(([top, foot], i) => {
        // The right edge of the window on the left, and the left edge of the one on the right, both turned around their middle.
        for (const [{ box }, side] of [[m.panels[i], 1], [m.panels[i + 1], -1]] as const) {
          const [cx, cy] = [box.left + box.width / 2, box.top + box.height / 2];
          const at = (y: number) => cx + (side * box.width) / 2 / Math.cos(turn) - (y - cy) * Math.tan(turn);
          expect(at(0)).toBeCloseTo(top);
          expect(at(m.tall)).toBeCloseTo(foot);
        }
      });
    });
  });

  it("stands the cups on the stone, inside their own season and under the words", () => {
    each((m, _, cups) => {
      const { cup, floor, pitch, behind, k } = m;
      expect(cup.top + cup.height * (104 / 150)).toBeCloseTo(floor);
      // The tallest cup's tip is 15.6 down in its drawing.
      expect(cup.top + cup.height * (15.6 / 150)).toBeGreaterThan(behind + 8 * k);
      // From one handle to the other it is seven tenths of its drawing.
      expect(cup.width * 0.7).toBeLessThan(pitch);
      cups.slice(1).forEach((_, i) => {
        const edge = m.cuts[i][1] + (m.cuts[i][0] - m.cuts[i][1]) * ((m.tall - floor) / m.tall);
        expect(edge / pitch).toBeCloseTo(Math.round(edge / pitch));
      });
    });
  });

  it("has room for two cups at once in large text", () => {
    expect(mantelOf(402, [{ cups: 1, sun: 0.7 }, { cups: 1, sun: 0.7 }], true).pitch).toBe(201);
    expect(mantelOf(402, [{ cups: 3, sun: 0.7 }], true).pitch).toBeCloseTo(167.5);
  });
});
