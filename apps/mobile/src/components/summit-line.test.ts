import { describe, expect, it } from "vitest";
import { summits } from "@/theme/print-files";
import { palette } from "@/theme/tokens";
import { ledgesOf, shelfOf, SKY, summitOf } from "./summit-line";

const PHONES = [320, 360, 375, 402, 430];
const at = (rows: { rank: number | null; name: string }[]) => ledgesOf(rows).map(({ place, row }) => `${place} ${row?.name ?? "–"}`);

describe("who stands on the summit", () => {
  it("puts first place in the middle, second on the left and third on the right", () => {
    expect(at([{ rank: 1, name: "A" }, { rank: 2, name: "B" }, { rank: 3, name: "C" }, { rank: 4, name: "D" }])).toEqual(["2 B", "1 A", "3 C"]);
  });

  it("shows everybody who shares a place, on the same height", () => {
    expect(at([{ rank: 1, name: "A" }, { rank: 1, name: "B" }, { rank: 3, name: "C" }])).toEqual(["1 B", "1 A", "3 C"]);
    expect(at([{ rank: 1, name: "A" }, { rank: 2, name: "B" }, { rank: 2, name: "C" }])).toEqual(["2 B", "1 A", "2 C"]);
    expect(at([{ rank: 1, name: "A" }, { rank: 1, name: "B" }, { rank: 1, name: "C" }, { rank: 1, name: "D" }])).toEqual(["1 B", "1 A", "1 C"]);
  });

  it("leaves a ledge open that nobody has reached, or whose athlete is gone", () => {
    expect(at([])).toEqual(["2 –", "1 –", "3 –"]);
    expect(at([{ rank: 1, name: "A" }, { rank: null, name: "B" }])).toEqual(["2 –", "1 A", "3 –"]);
    expect(at([{ rank: 1, name: "A" }, { rank: 3, name: "C" }, { rank: 4, name: "D" }])).toEqual(["2 –", "1 A", "3 C"]);
  });
});

describe("the summit's picture", () => {
  it("gives each picture its own room, on every phone", () => {
    for (const width of PHONES) {
      const { mark, edge } = summitOf(width);
      const column = (width - 2 * edge) / 3;
      expect(mark(1).size).toBeLessThan(column);
      expect(edge + column / 2 - mark(2).size / 2).toBeGreaterThan(0);
      // Below the words over it.
      expect(mark(1).top).toBeGreaterThan(24);
      expect(mark(1).top).toBeLessThan(mark(2).top);
      expect(mark(2).top).toBeLessThan(mark(3).top);
    }
  });

  it("has every column over the middle of its rock", () => {
    // The flat top of each rock: from and to, in its own units.
    const flat = { left: [24, 140], middle: [6, 134], right: [0, 116] } as const;
    const { rock, edge, k } = summitOf(400);
    (["left", "middle", "right"] as const).forEach((side, i) => {
      const middle = edge + ((i + 0.5) * (400 - 2 * edge)) / 3;
      const [from, to] = flat[side].map((x) => rock(side, 1).x + x * k);
      expect(Math.abs(middle - (from + to) / 2)).toBeLessThan(6);
    });
  });

  it("has first place in front of the sun, which stays clear of the words", () => {
    for (const width of PHONES) {
      const { sun, mark } = summitOf(width);
      expect(2 * sun.r).toBeGreaterThan(mark(1).size);
      expect(sun.y - sun.r).toBeGreaterThan(0);
    }
  });

  it("keeps the words over it readable in every season, by day and by night", () => {
    for (const width of PHONES)
      for (const { day, night } of Object.values(summits))
        for (const { sky } of [day, night]) {
          // The sky is lightest behind the switch between the boards. Its words end this far over its line.
          const behind = colorAt(sky, (SKY - 14) / (SKY + summitOf(width).base));
          expect(contrast(palette.field.textMuted, behind)).toBeGreaterThanOrEqual(4.5);
        }
  });
});

const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

function colorAt(stops: readonly (readonly [number, string])[], share: number) {
  const next = Math.max(1, stops.findIndex(([to]) => to >= share));
  const [[a, from], [b, to]] = [stops[next - 1], stops[next]];
  const end = channels(to);
  return channels(from).map((v, i) => v + ((end[i] - v) * (share - a)) / (b - a));
}

function contrast(text: string, behind: number[]) {
  const light = (rgb: number[]) => rgb.map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4)).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
  const [high, low] = [light(channels(text)), light(behind)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
}

describe("the stone a month's winners stand on", () => {
  it("has room for two or three next to each other, on every phone", () => {
    for (const width of PHONES)
      for (const count of [1, 2, 3]) {
        const { stone, mark } = shelfOf(width, count);
        const { base, sun } = summitOf(width);
        expect(mark.size).toBeLessThan(width / count);
        // They stand on it, over the foot of the picture.
        expect(mark.top + mark.size).toBeGreaterThan(stone);
        expect(mark.top + mark.size).toBeLessThan(base);
        // The moon is up behind them.
        expect(sun.y - sun.r).toBeLessThan(mark.top);
      }
  });

  it("leaves the moon free between two", () => {
    const { mark } = shelfOf(400, 2);
    expect(100 + mark.size / 2).toBeLessThan(200 - summitOf(400).sun.r + 6);
  });
});
