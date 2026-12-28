import { describe, expect, it } from "vitest";
import { seasonPrint } from "@/theme/seasons";
import { cardOf, standOf } from "./cup-stand-line";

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

describe("a cup on a card", () => {
  const cards = PHONES.flatMap((phone) => SEASONS.flatMap((season) => [2, 1.4].map((ratio) => ({ width: phone - 40, height: Math.round((phone - 40) / ratio), sun: seasonPrint(season).sun }))));

  it("has the landscape behind all of it, also when its words need more room", () => {
    for (const { width, height, sun } of cards) {
      const { land } = cardOf(width, height, sun);
      expect(land.left).toBeLessThanOrEqual(0);
      expect(land.top).toBeLessThanOrEqual(0);
      expect(land.left + land.width).toBeGreaterThanOrEqual(width);
      expect(land.top + land.height).toBeGreaterThanOrEqual(height - 0.5);
    }
  });

  it("stands in front of the sun, within the card and beside the words", () => {
    for (const { width, height, sun } of cards) {
      const { land, cup, stone, words } = cardOf(width, height, sun);
      const middle = land.left + sun * land.width;
      expect(cup.left + cup.width / 2).toBeCloseTo(middle);
      // On every card in the same place, also on one that its words make taller.
      expect(middle / width).toBeGreaterThan(0.68);
      expect(middle / width).toBeLessThan(0.74);
      // The widest cup reaches from 24.7 to 95.3 of the 120 its drawing is wide. The words have 16 points of air at their end.
      expect(cup.left + cup.width * (95.3 / 120)).toBeLessThan(width);
      expect(cup.left + cup.width * (24.7 / 120)).toBeGreaterThan(words - 16);
      expect(cup.top).toBeGreaterThan(0);
      const foot = cup.top + cup.height * (104 / 150);
      expect(foot).toBeGreaterThan(stone);
      expect(foot).toBeLessThan(height);
    }
  });
});
