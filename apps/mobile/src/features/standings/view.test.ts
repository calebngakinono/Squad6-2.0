import { SEP, squadStandingSchema, standingsPlaceSchema } from "@squad-six/shared";
import { describe, expect, it } from "vitest";
import { compactNumber, formatPoints, myPlace, seasonYears, squadLine, squadSubtitle } from "./view";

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

describe("myPlace", () => {
  const row = (rank: number | null, name: string, points: number, mine = false) => ({ rank, name, points, mine });
  it("shows the gap to the one above, one point more to pass", () => {
    expect(myPlace([row(1, "A", 900), row(2, "B", 700), row(3, "Me", 650, true)])).toEqual({ rank: 3, points: 650, kind: "chase", gap: 51, ahead: "B", aheadRank: 2 });
  });
  it("shows my lead when first", () => {
    expect(myPlace([row(2, "B", 700), row(1, "Me", 900, true)])).toEqual({ rank: 1, points: 900, kind: "lead", by: 200, over: "B" });
    expect(myPlace([row(1, "Me", 10, true)])).toEqual({ rank: 1, points: 10, kind: "lead", by: 0, over: null });
  });
  it("is null when I'm not ranked", () => {
    expect(myPlace([row(1, "A", 9), row(null, "Me", 0, true)])).toBeNull();
  });
});

describe("squadLine", () => {
  const s = { city: "Denver, Colorado", members: 5, is_ranked: true };
  it("drops the city on a one-city board", () => {
    expect(squadLine(s, false)).toBe("5 athletes");
    expect(squadLine(s, true)).toBe(`Denver, Colorado${SEP}5 athletes`);
  });
  it("says what an unranked squad needs", () => {
    expect(squadLine({ ...s, members: 3, is_ranked: false }, true)).toBe("1 more athlete to be ranked");
  });
});
