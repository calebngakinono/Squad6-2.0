import type { AchievementDefinition, CompetitionPeriod, EarnedAchievement, StandingsPlace } from "@squad-six/shared";
import { describe, expect, it } from "vitest";
import { areaOf, decidedMonth, earlierOf, fullMonthOf, monthsOf, nextAwards, openWords, placesOf, readArea, readSince, winnersOf, wonWith, type Won } from "./month";

const DENVER = "city:5419384";
const US = "country:US";
const SORT: Record<string, number> = { squad_of_the_month: 301, athlete_of_the_month: 301, most_improved_squad: 302, most_consistent: 302, most_improved: 303, unbroken_squad: 303, rookie_of_the_month: 304, perfect_month: 305 };

/** Somebody's award of a month. In Denver, unless it says otherwise. */
function won(key: string, who: string, { month = "2026-11", area = DENVER as string | null, stats = {} as Record<string, unknown> } = {}): Won {
  const [scope, at] = area?.split(":") ?? [null, null];
  const squad = key.includes("squad");
  const award: EarnedAchievement = {
    id: `${key} ${who} ${month} ${area}`, definition_key: key, criteria_version: 1, earned_at: "2026-12-09T12:00:00Z", period_id: month,
    scope, city_id: scope === "city" ? Number(at) : null, country_code: scope ? "US" : null, stats: { ...(scope && { place: scope === "city" ? "Denver" : "United States" }), ...stats },
  };
  const def = { key, name: key, kind: "monthly_award", subject: squad ? "squad" : "athlete", exclusive: !!scope, sort: SORT[key], artwork: "", criteria: key === "perfect_month" ? { workouts_per_week: 3 } : {} } as unknown as AchievementDefinition;
  return { award, def, owner: { kind: squad ? "squad" : "athlete", id: who }, winner: who };
}
const names = (all: readonly Won[]) => all.map(({ def, winner }) => `${def.key} ${winner}`);

describe("where awards are given", () => {
  it("is a city or a country, and nowhere for what everybody can earn", () => {
    expect(areaOf(won("most_improved", "Ada").award)).toBe(DENVER);
    expect(areaOf(won("most_improved", "Ada", { area: US }).award)).toBe(US);
    expect(areaOf(won("perfect_month", "Ada", { area: null }).award)).toBeNull();
  });
  it("only follows a link to a place that can exist", () => {
    expect([DENVER, US, "city:US", "country:usa", "city:1),or(id.gt.0", "", undefined].map(readArea)).toEqual([DENVER, US, null, null, null, null, null]);
  });
  it("offers my city and my country, and before them the place an award is from", () => {
    const mine = { city_id: 5419384, city: "Denver", country_code: "US", country: "United States" } as StandingsPlace;
    const both = [{ value: DENVER, label: "Denver" }, { value: US, label: "United States" }];
    expect(placesOf(mine, null, [])).toEqual(both);
    expect(placesOf(mine, US, [])).toEqual(both);
    const boise = { ...won("most_improved", "Ada", { area: "city:5586437", stats: { place: "Boise" } }) };
    expect(placesOf(mine, "city:5586437", [boise])).toEqual([{ value: "city:5586437", label: "Boise" }, ...both]);
    expect(placesOf(null, null, [])).toEqual([]);
  });
});

describe("a month's awards", () => {
  const all = [
    won("rookie_of_the_month", "Omar"), won("most_consistent", "Maya"), won("athlete_of_the_month", "Skye"), won("most_improved_squad", "Early Birds"),
    won("squad_of_the_month", "Mile High Six"), won("most_improved", "Dana"), won("athlete_of_the_month", "Milo", { area: US }), won("athlete_of_the_month", "Ruth", { month: "2026-10" }),
  ];
  it("have the squad and the athlete of the month in front, and the others in their order", () => {
    const { standing, rest } = winnersOf(all, DENVER, "2026-11");
    expect(names(standing)).toEqual(["squad_of_the_month Mile High Six", "athlete_of_the_month Skye"]);
    expect(names(rest)).toEqual(["most_improved_squad Early Birds", "most_consistent Maya", "most_improved Dana", "rookie_of_the_month Omar"]);
  });
  it("are another month's or another place's when that is picked", () => {
    expect(names(winnersOf(all, US, "2026-11").standing)).toEqual(["athlete_of_the_month Milo"]);
    expect(names(winnersOf(all, DENVER, "2026-10").standing)).toEqual(["athlete_of_the_month Ruth"]);
    expect(winnersOf(all, DENVER, "2026-09")).toEqual({ standing: [], rest: [] });
  });
  it("show everybody who shares one, and never more than three in front", () => {
    const shared = [...all, won("squad_of_the_month", "Sloan’s Lake Lifters")];
    expect(names(winnersOf(shared, DENVER, "2026-11").standing)).toEqual(["squad_of_the_month Mile High Six", "squad_of_the_month Sloan’s Lake Lifters", "athlete_of_the_month Skye"]);
    const crowd = winnersOf([...shared, won("squad_of_the_month", "Platte River Six")], DENVER, "2026-11");
    // Nobody is left out: whoever finds no room in front is the first below.
    expect(names(crowd.standing)).toEqual(["squad_of_the_month Mile High Six", "squad_of_the_month Platte River Six", "athlete_of_the_month Skye"]);
    expect(names(crowd.rest)[0]).toBe("squad_of_the_month Sloan’s Lake Lifters");
  });
  it("say what they were won with", () => {
    const line = (key: string, stats: Record<string, unknown>) => wonWith(won(key, "Ada", { stats }).award);
    expect(line("athlete_of_the_month", { points: 3615, competitors: 55 })).toBe("3,615 points");
    expect(line("most_consistent", { points: 2140, active_days: 19 })).toBe("19 training days");
    expect(line("most_improved", { points: 3395, improvement: 1240, previous_points: 2155 })).toBe("Up 1,240 points from October");
    expect(line("most_improved", { points: 3395, improvement: 1 })).toBe("Up 1 point from October");
    expect(line("athlete_of_the_month", {})).toBeNull();
  });
});

describe("the months to pick from", () => {
  const all = [won("most_improved", "Ada", { month: "2026-09" }), won("most_improved", "Ada"), won("most_consistent", "Ada"), won("most_improved", "Ada", { month: "2026-10", area: US })];
  it("are the ones with awards there, the last one first", () => {
    expect(monthsOf(all, DENVER)).toEqual(["2026-11", "2026-09"]);
    expect(monthsOf(all, US)).toEqual(["2026-10"]);
    expect(monthsOf(all, null)).toEqual([]);
    // Nobody has won anything yet in the month that is under way, wherever I live.
    expect(monthsOf(all, null, "2026-12")).toEqual(["2026-12"]);
  });
  it("have the month a link names, also without any award", () => {
    expect(monthsOf(all, DENVER, "2026-10")).toEqual(["2026-11", "2026-10", "2026-09"]);
    expect(monthsOf(all, DENVER, "2026-11")).toEqual(["2026-11", "2026-09"]);
    expect(monthsOf(all, DENVER, "2026-fall")).toEqual(["2026-11", "2026-09"]);
    expect(monthsOf(all, DENVER, "2026-10", "2026-12", null)).toEqual(["2026-12", "2026-11", "2026-10", "2026-09"]);
  });
  it("say who stood in front before", () => {
    const before = [won("squad_of_the_month", "Early Birds", { month: "2026-10" }), won("athlete_of_the_month", "Ruth", { month: "2026-10" }), won("most_consistent", "Dana", { month: "2026-09" })];
    const earlier = earlierOf([...before, ...all], DENVER, "2026-11");
    expect(earlier.map(({ id, name, standing }) => [id, name, names(standing)])).toEqual([
      ["2026-10", "October 2026", ["squad_of_the_month Early Birds", "athlete_of_the_month Ruth"]],
      ["2026-09", "September 2026", []],
    ]);
  });
});

describe("which months are read", () => {
  it("starts with the last one that is decided, eight days after its end", () => {
    expect(decidedMonth("2026-12-26", new Date("2026-12-26T12:00:00Z"))).toBe("2026-11");
    expect(decidedMonth("2027-01-05", new Date("2027-01-05T12:00:00Z"))).toBe("2026-11");
    expect(decidedMonth("2027-01-09", new Date("2027-01-09T12:00:00Z"))).toBe("2026-12");
  });
  it("goes back a year, or as far as a link does", () => {
    expect(readSince("2026-12-26")).toBe("2025-12");
    expect(readSince("2026-12-26", "2026-10")).toBe("2025-12");
    expect(readSince("2026-12-26", "2025-03")).toBe("2025-03");
    expect(readSince("2026-12-26", "0000")).toBe("2025-12");
  });
});

describe("a full month in my squad", () => {
  const all = [won("perfect_month", "Noor Haddad", { area: null }), won("perfect_month", "me", { area: null }), won("perfect_month", "Jules", { area: null, month: "2026-10" }), won("unbroken_squad", "Early Birds", { area: null, stats: { members: 6 } })];
  it("says who did it, me first, and opens mine", () => {
    const [squad, perfect] = fullMonthOf(all, "2026-11", "me");
    expect([squad.opens.owner.id, squad.who, squad.line]).toEqual(["Early Birds", "Early Birds", "All 6 members, every week"]);
    expect([perfect.opens.owner.id, perfect.who, perfect.line]).toEqual(["me", "You and Noor", "3 workouts or more, every week"]);
    expect(fullMonthOf(all, "2026-10", "me").map(({ who }) => who)).toEqual(["Jules"]);
    expect(fullMonthOf(all, "2026-09", "me")).toEqual([]);
  });
});

describe("the awards still to come", () => {
  const december: CompetitionPeriod = { id: "2026-12", kind: "month", starts_on: "2026-12-01", ends_on: "2026-12-31", today: "2026-12-26", days_left: 5, status: "active", final_at: "2027-01-09T12:00:00+00:00", ranked: true, titles: true, points_paused: false };
  it("have a day, but not in a month of practice", () => {
    expect(nextAwards(december)).toEqual({ title: "December’s awards", value: "January 9" });
    expect(nextAwards({ ...december, status: "closing" })).toEqual({ title: "December’s awards", value: "January 9" });
    expect([nextAwards({ ...december, titles: false }), nextAwards({ ...december, titles: undefined }), nextAwards(null)]).toEqual([null, null, null]);
  });
  it("are promised only as far as the server does", () => {
    const here = { month: null, home: true };
    expect(openWords(december, here)).toEqual({ title: "Still to be won", line: "December’s awards are given on January 9." });
    expect(openWords({ ...december, status: "closing" }, here).title).toBe("Soon decided");
    expect(openWords({ ...december, ranked: false, titles: false }, here)).toEqual({ title: "No awards yet", line: "December is for practice and has no awards." });
    expect(openWords({ ...december, titles: false }, here)).toEqual({ title: "No awards yet", line: "December has no awards." });
    expect(openWords(null, here).line).toBe("A month’s awards are given as soon as its results are final.");
  });
  it("aren't mixed up with a month that had none, or with a city that isn't set", () => {
    expect(openWords(december, { month: "2026-10", home: true })).toEqual({ title: "Nothing for October", line: "No award was given here, or its winner keeps it private." });
    expect(openWords(december, { month: "2026-12", home: true }).title).toBe("Still to be won");
    expect(openWords(december, { month: null, home: false }).title).toBe("Where is home?");
  });
});
