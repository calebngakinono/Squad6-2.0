import { describe, expect, it } from "vitest";
import { addDays, localDateIn, monthOf, nextPeriod, periodById, periodFinalAt, periodProgress, periodTitle, previousPeriod, seasonOf, weekStart } from "./seasons";

describe("seasons (same calendar as the SQL functions)", () => {
  it.each([
    ["2026-11-30", "2026-fall"], ["2026-12-01", "2027-winter"], ["2026-12-31", "2027-winter"], ["2027-01-01", "2027-winter"],
    ["2027-02-28", "2027-winter"], ["2027-03-01", "2027-spring"], ["2027-05-31", "2027-spring"], ["2027-06-01", "2027-summer"],
    ["2027-08-31", "2027-summer"], ["2027-09-01", "2027-fall"], ["2028-02-29", "2028-winter"],
  ])("%s is in %s", (date, id) => expect(seasonOf(date).id).toBe(id));

  it("Winter is named by the year it ends and crosses the year change", () => {
    expect(seasonOf("2026-12-17")).toMatchObject({ name: "Winter 2027", startsOn: "2026-12-01", endsOn: "2027-02-28", year: 2027, seasonType: "winter" });
  });

  it("leap years: Winter 2028 ends on February 29", () => {
    expect(seasonOf("2028-01-10").endsOn).toBe("2028-02-29");
    expect(monthOf("2028-02-03").endsOn).toBe("2028-02-29");
    expect(seasonOf("2100-01-10").endsOn).toBe("2100-02-28"); // 2100 is not a leap year
  });

  it("every season is three whole months, back to back for years", () => {
    let s = seasonOf("2025-12-01");
    for (let i = 0; i < 400; i++) {
      const n = nextPeriod(s);
      expect(n.startsOn).toBe(addDays(s.endsOn, 1));
      expect(previousPeriod(n).id).toBe(s.id);
      s = n;
    }
  });

  it("parses ids and refuses anything else", () => {
    expect(periodById("2027-winter")).toEqual(seasonOf("2027-01-01"));
    expect(periodById("2026-12")).toMatchObject({ name: "December 2026", startsOn: "2026-12-01", endsOn: "2026-12-31" });
    expect(() => periodById("2027-autumn")).toThrow();
    expect(() => periodById("2027-13")).toThrow();
  });

  it("months reset without touching the season", () => {
    expect(previousPeriod(monthOf("2027-01-05")).id).toBe("2026-12");
    expect(seasonOf("2027-01-05").id).toBe(seasonOf("2026-12-05").id);
  });

  it("final results wait for the last time zone plus the grace days", () => {
    expect(periodFinalAt(monthOf("2026-12-01")).toISOString()).toBe("2027-01-09T12:00:00.000Z");
    expect(periodFinalAt(periodById("2027-winter")).toISOString()).toBe("2027-03-15T12:00:00.000Z");
  });

  it("today follows the home time zone, including across daylight saving", () => {
    const at = new Date("2026-11-30T10:30:00Z");
    expect(localDateIn("Pacific/Kiritimati", at)).toBe("2026-12-01"); // UTC+14: Winter has started
    expect(localDateIn("America/Los_Angeles", at)).toBe("2026-11-30"); // still Fall
    expect(localDateIn("Europe/London", new Date("2027-03-28T00:30:00Z"))).toBe("2027-03-28"); // DST change night
  });

  it("progress and days left", () => {
    const w = periodById("2027-winter");
    expect(periodProgress(w, "2026-12-01")).toEqual({ daysLeft: 89, progress: 1 / 90, status: "active" });
    expect(periodProgress(w, "2027-02-28")).toEqual({ daysLeft: 0, progress: 1, status: "active" });
    expect(periodProgress(w, "2027-03-01").status).toBe("over");
    expect(periodProgress(w, "2026-11-30").status).toBe("upcoming");
  });
});

describe("weekStart", () => {
  it("is the Monday of that week, across months and years", () => {
    expect(weekStart("2026-12-08")).toBe("2026-12-07");
    expect(weekStart("2026-12-13")).toBe("2026-12-07");
    expect(weekStart("2026-12-07")).toBe("2026-12-07");
    expect(weekStart("2027-01-02")).toBe("2026-12-28");
  });
});

describe("periodTitle", () => {
  it("is short enough for a headline", () => {
    expect(["2027-winter", "2026-fall", "2026-09", "2000-spring"].map((id) => periodTitle(periodById(id)))).toEqual(["Winter ’27", "Fall ’26", "September", "Spring ’00"]);
  });
});
