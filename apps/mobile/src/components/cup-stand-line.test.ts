import { describe, expect, it } from "vitest";
import { seasonPrint } from "@/theme/seasons";
import { standOf } from "./cup-stand-line";

const PHONES = [320, 360, 375, 402, 430, 480];
const SEASONS = ["2027-winter", "2027-spring", "2027-summer", "2027-fall"];

describe("a cup in front of its season", () => {
  it("fills the page with every season's landscape, and has its sun in the same place", () => {
    for (const width of PHONES)
      for (const season of SEASONS) {
        const { sun } = seasonPrint(season);
        const { land } = standOf(width, sun);
        expect(land.left).toBeLessThanOrEqual(0);
        expect(land.left + land.width).toBeGreaterThanOrEqual(width);
        expect((land.left + sun * land.width) / width).toBeCloseTo(0.73);
      }
  });

  it("lets the landscape end at the picture's foot, and the cup stand on the rock beside the sun", () => {
    for (const width of PHONES) {
      const { tall, land, rock, cup, k } = standOf(width, 0.7);
      expect(land.top + land.height).toBeCloseTo(tall, 0);
      expect(rock.top + rock.height).toBeCloseTo(tall, 0);
      const foot = cup.top + cup.height * (104 / 150);
      expect(foot).toBeGreaterThan(rock.top + 13 * k);
      expect(foot).toBeLessThan(rock.top + 27 * k);
      // The tallest cup's tip is 15.6 down in its drawing: under the words, and the sun (a tenth of the landscape) is free.
      expect(cup.top + cup.height * (15.6 / 150)).toBeGreaterThan(8);
      expect(cup.left + cup.width * 0.8).toBeLessThan(0.73 * width - 0.1 * land.width);
    }
  });
});
