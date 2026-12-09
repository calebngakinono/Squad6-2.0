import { squadStandingSchema, standingsPlaceSchema } from "@squad-six/shared";
import { describe, expect, it } from "vitest";
import { compactNumber, formatPoints, seasonYears, squadSubtitle } from "./view";

describe("seasonYears", () => {
  it("offers every season since the first, newest first", () => {
    expect(seasonYears(new Date(2026, 10, 12))).toEqual([2026]);
    expect(seasonYears(new Date(2028, 0, 1))).toEqual([2028, 2027, 2026]);
  });

  it("never offers a season before the first one", () => {
    expect(seasonYears(new Date(2020, 5, 1))).toEqual([2026]);
  });
});

describe("display", () => {
  it("formats points with thousands separators", () => {
    expect(formatPoints(48256)).toBe("48,256");
    expect(formatPoints(0)).toBe("0");
  });

  it("says how many more members a squad needs to be ranked (four in total)", () => {
    expect(squadSubtitle({ city: "Denver, Colorado", members: 4, is_ranked: true })).toBe("Denver, Colorado ∙ 4 athletes");
    expect(squadSubtitle({ city: "Denver, Colorado", members: 3, is_ranked: false })).toBe("Denver, Colorado ∙ 3 athletes ∙ 1 more athlete to be ranked");
    expect(squadSubtitle({ city: "Denver, Colorado", members: 1, is_ranked: false })).toBe("Denver, Colorado ∙ 1 athlete ∙ 3 more athletes to be ranked");
  });
});

describe("row schemas", () => {
  it("accept what the database returns", () => {
    expect(squadStandingSchema.safeParse({ rank: null, squad_id: "s", name: "Trio", city: "Denver, Colorado", country: "United States", points: 27000, members: 3, is_ranked: false, is_mine: false }).success).toBe(true);
    expect(standingsPlaceSchema.safeParse({ city_id: 5419384, city: "Denver", country_code: "US", country: "United States" }).success).toBe(true);
  });
});

describe("compactNumber", () => {
  it("stays exact up to 9,999, then shortens without rounding up", () => {
    expect(compactNumber(0)).toBe("0");
    expect(compactNumber(9_999)).toBe("9,999");
    expect(compactNumber(10_000)).toBe("10K");
    expect(compactNumber(12_480)).toBe("12.4K"); // never claims more than was earned
    expect(compactNumber(128_950)).toBe("128K");
    expect(compactNumber(1_250_000)).toBe("1.2M");
  });
});
