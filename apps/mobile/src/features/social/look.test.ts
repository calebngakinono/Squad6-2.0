import { expect, it } from "vitest";
import { isStatement, lengthOf, shapeOf } from "./look";

it("shows a photo whole, unless it is taller than 4:5 or wider than 16:9", () => {
  expect(shapeOf(1080, 1350)).toBe(0.8);
  expect(shapeOf(1000, 1000)).toBe(1);
  expect(shapeOf(1080, 1920)).toBe(0.8);
  expect(shapeOf(3000, 1000)).toBeCloseTo(16 / 9);
});

it("has a shape for a photo of unknown size", () => {
  expect(shapeOf(null, null)).toBeCloseTo(4 / 3);
  expect(shapeOf(0, 0)).toBeCloseTo(4 / 3);
});

it("says a few words louder, and not a story", () => {
  expect(isStatement("Day one.")).toBe(true);
  expect(isStatement("a".repeat(100))).toBe(true);
  expect(isStatement("a".repeat(101))).toBe(false);
  expect(isStatement("one\ntwo\nthree")).toBe(true);
  expect(isStatement("one\ntwo\nthree\nfour")).toBe(false);
});

it("says how long a video is, in whole seconds", () => {
  expect(lengthOf(12)).toBe("0:12");
  expect(lengthOf(4.4)).toBe("0:04");
  // The phone's own editor cuts to a minute, never quite exactly.
  expect(lengthOf(59.7)).toBe("1:00");
  expect(lengthOf(60.02)).toBe("1:00");
});
