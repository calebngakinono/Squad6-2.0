import { SEP, squadStandingSchema, standingsPlaceSchema } from "@squad-six/shared";
import { describe, expect, it } from "vitest";
import { compactNumber, formatPoints, movement, myPlace, periodOptions, squadLine, squadPlace, squadSubtitle } from "./view";

describe("periodOptions", () => {
  it("offers the four standard periods, then finished seasons back to the first one", () => {
    expect(periodOptions("2026-12-18").map((o) => o.label)).toEqual(["This month", "Last month", "This season", "All time", "Fall 2026", "Summer 2026", "Spring 2026", "Winter 2026"]);
    expect(periodOptions("2026-01-10").map((o) => o.value)).toEqual(["this_month", "last_month", "this_season", "all_time"]);
    expect(periodOptions("2027-03-02")[4]).toEqual({ value: "2027-winter", label: "Winter 2027" });
  });
});

describe("movement", () => {
  it("shows places gained or lost since yesterday", () => {
    expect(movement(1, 3)).toEqual({ text: "▲ 2", label: "up 2 places since yesterday" });
    expect(movement(4, 3)).toEqual({ text: "▼ 1", label: "down 1 place since yesterday" });
    expect(movement(2, 2)).toBeNull();
    expect(movement(2, null)).toBeNull();
    expect(movement(null, 2)).toBeNull();
  });
});

describe("squadPlace", () => {
  const row = { rank: 2, is_ranked: true, city: "Las Vegas, Nevada", points: 1240, points_to_next: 85 };

  it("says where the squad stands and what it takes to move up", () => {
    expect(squadPlace(row)).toEqual({ place: "#2 in Las Vegas", points: "1,240 points, 85 more to move up" });
  });

  it("has nothing to move up to in first place, and no town without a home city", () => {
    expect(squadPlace({ ...row, rank: 1, points_to_next: null })).toEqual({ place: "#1 in Las Vegas", points: "1,240 points" });
    expect(squadPlace({ ...row, city: null })).toEqual({ place: "#2", points: "1,240 points, 85 more to move up" });
  });

  it("gives no place to a squad that isn't ranked yet", () => {
    expect(squadPlace({ ...row, rank: null, is_ranked: false, points: 1, points_to_next: null })).toEqual({ place: null, points: "1 point so far" });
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
