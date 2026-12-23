import { describe, expect, test } from "vitest";
import { SEASON_TYPES } from "@squad-six/shared";
import { contrastRatio } from "./contrast";
import { seasonPrint } from "./seasons";
import { palette } from "./tokens";

describe("season artwork", () => {
  test.each(SEASON_TYPES)("preserves the first %s print and its competition year", (season) => {
    const print = seasonPrint(`2027-${season}`);
    expect(print.edition).toBe("first-light");
    expect(print.season).toBe(season);
    expect(print.period.year).toBe(2027);
    expect(contrastRatio(print.accent, palette.field.background)).toBeGreaterThanOrEqual(4.5);
  });
  test("does not treat a month as an edition", () => expect(() => seasonPrint("2027-02")).toThrow());
});
