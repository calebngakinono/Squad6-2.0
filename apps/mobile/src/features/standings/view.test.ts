import { standingsPlaceSchema, type CompetitionPeriod, type LeaderboardRow } from "@squad-six/shared";
import { describe, expect, it } from "vitest";
import { boardOf, choiceOf, compactNumber, excerpt, formatPoints, movementOf, periodOf, periodOptions, placedBy, raceOf, squadPlace, statusOf, whyUnranked } from "./view";

const denver = { city_id: 5419384, city: "Denver", country_code: "US", country: "United States" };

describe("boardOf", () => {
  const mine = { squads: denver, people: denver, inSquad: true };

  it("opens on my squad's board in my city, or on my own without a squad", () => {
    expect(boardOf({}, mine)).toMatchObject({ board: "squads", scope: "city", area: "Denver" });
    expect(boardOf({}, { ...mine, inSquad: false })).toMatchObject({ board: "people", scope: "city" });
  });

  it("follows what is asked for, as far as the board has it", () => {
    expect(boardOf({ board: "people", scope: "squad" }, mine)).toMatchObject({ board: "people", scope: "squad", area: "your squad" });
    expect(boardOf({ board: "squads", scope: "squad" }, mine)).toMatchObject({ board: "squads", scope: "city" });
    expect(boardOf({ board: "worlds", scope: "world" }, mine)).toMatchObject({ board: "squads", scope: "city" });
  });

  it("has only the squad for an athlete without a city, and nothing for one without either", () => {
    expect(boardOf({ board: "people" }, { squads: null, people: null, inSquad: true }).places.map((p) => p.label)).toEqual(["My squad"]);
    expect(boardOf({}, { squads: null, people: null, inSquad: false })).toEqual({ board: "people", places: [], scope: null, area: null });
  });

  it("writes a country the way a sentence does", () => {
    const area = (country: string) => boardOf({ scope: "country" }, { ...mine, squads: { ...denver, country } }).area;
    expect(["United States", "Netherlands", "Dominican Republic", "Cayman Islands"].map(area)).toEqual(["the United States", "the Netherlands", "the Dominican Republic", "the Cayman Islands"]);
    expect(["Canada", "Germany", "Mexico"].map(area)).toEqual(["Canada", "Germany", "Mexico"]);
  });
});

describe("placedBy", () => {
  const mine = { squads: denver, people: denver, inSquad: true };
  const boise = [{ city: "Boise", country: "Canada" }] as LeaderboardRow[];
  const labels = (scope: string, rows: LeaderboardRow[]) => {
    const { places, area } = placedBy(boardOf({ board: "people", scope }, mine), rows);
    return [...places.map((p) => p.label), area];
  };

  it("calls a board by the city it was ranked in, which can be another one than today's", () => {
    expect(labels("city", boise)).toEqual(["My squad", "Boise", "United States", "Boise"]);
    expect(labels("country", boise)).toEqual(["My squad", "Denver", "Canada", "Canada"]);
  });

  it("keeps its name without rows, and for my squad, whose people live anywhere", () => {
    expect(labels("city", [])).toEqual(["My squad", "Denver", "United States", "Denver"]);
    expect(labels("squad", boise)).toEqual(["My squad", "Denver", "United States", "your squad"]);
    const nowhere = boardOf({}, { squads: null, people: null, inSquad: false });
    expect(placedBy(nowhere, boise)).toBe(nowhere);
  });
});

describe("periodOf", () => {
  it("knows which month or season a choice stands for today", () => {
    expect(["this_month", "last_month", "this_season", "2026-fall"].map((choice) => periodOf(choice, "2027-01-04")?.id)).toEqual(["2027-01", "2026-12", "2027-winter", "2026-fall"]);
    expect(periodOf("all_time", "2027-01-04")).toBeNull();
  });
});

describe("statusOf", () => {
  const winter: CompetitionPeriod = {
    id: "2027-winter", kind: "season", starts_on: "2026-12-01", ends_on: "2027-02-28", today: "2026-12-26", days_left: 64,
    status: "active", final_at: "2027-03-15T12:00:00+00:00", ranked: true, titles: true, points_paused: false,
  };

  it("counts the days of an official season", () => {
    expect(statusOf(winter)).toBe("64 days left");
    expect(statusOf({ ...winter, days_left: 1 })).toBe("1 day left");
    expect(statusOf({ ...winter, days_left: 0 })).toBe("Last day");
    expect(statusOf({ ...winter, today: "2026-12-01", days_left: 89 })).toBe("Opening day");
    expect(statusOf({ ...winter, kind: "month", today: "2026-12-01", days_left: 30 })).toBe("30 days left");
  });

  it("says when it has no titles", () => {
    expect(statusOf({ ...winter, titles: false })).toBe("64 days left ∙ No titles this season");
    expect(statusOf({ ...winter, titles: false, status: "final" })).toBe("Final results ∙ No titles this season");
  });

  it("calls practice by its name and has no countdown for it", () => {
    const practice = { ...winter, ranked: false, titles: false };
    expect(statusOf(practice)).toBe("Practice until Feb 28");
    expect(statusOf({ ...practice, status: "closing" })).toBe("Practice ∙ Provisional until Mar 15");
    expect(statusOf({ ...practice, status: "final" })).toBe("Practice ∙ Final results");
  });

  it("is provisional until the close, then final", () => {
    expect(statusOf({ ...winter, status: "closing" })).toBe("Provisional until Mar 15");
    expect(statusOf({ ...winter, status: "final" })).toBe("Final results");
  });

  it("promises nothing when an older server says nothing about it", () => {
    const { ranked: _, titles: __, ...older } = winter;
    expect(statusOf(older)).toBe("64 days left");
  });
});

describe("periodOptions", () => {
  it("offers the four standard periods, then finished seasons back to the first one", () => {
    expect(periodOptions("2026-12-18").map((o) => o.label)).toEqual(["This month", "Last month", "This season", "All time", "Fall 2026", "Summer 2026", "Spring 2026", "Winter 2026"]);
    expect(periodOptions("2026-01-10").map((o) => o.value)).toEqual(["this_month", "last_month", "this_season", "all_time"]);
    expect(periodOptions("2027-03-02")[4]).toEqual({ value: "2027-winter", label: "Winter 2027" });
  });
});

describe("choiceOf", () => {
  it("shows the month or season a link names, whatever its name is among the choices", () => {
    expect(["2026-11", "2026-12", "2027-winter", "2026-fall", "last_month"].map((asked) => choiceOf(asked, "2026-12-26"))).toEqual(["last_month", "this_month", "this_season", "2026-fall", "last_month"]);
    expect(choiceOf(undefined, "2026-12-26")).toBe("this_season");
  });
  it("offers a month further back next to the others for as long as it is shown", () => {
    expect(choiceOf("2026-10", "2026-12-26")).toBe("2026-10");
    expect(periodOptions("2026-12-26", "2026-10").map((o) => o.label).slice(0, 4)).toEqual(["This month", "Last month", "October 2026", "This season"]);
    expect(periodOf("2026-10", "2026-12-26")?.name).toBe("October 2026");
  });
  it("doesn't follow a link to nowhere", () => {
    expect(["2027-03", "2025-02", "nonsense"].map((asked) => choiceOf(asked, "2026-12-26"))).toEqual(["this_season", "this_season", "this_season"]);
  });
});

describe("movementOf", () => {
  it("says how many places were gained or lost since yesterday", () => {
    expect(movementOf({ rank: 1, previous_rank: 3 })).toEqual({ up: true, places: 2, words: "Up 2 places since yesterday" });
    expect(movementOf({ rank: 4, previous_rank: 3 })).toEqual({ up: false, places: 1, words: "Down 1 place since yesterday" });
  });

  it("says nothing without a change, or without a place on one of the two days", () => {
    expect([[2, 2], [2, null], [null, 2]].map(([rank, previous_rank]) => movementOf({ rank, previous_rank }))).toEqual([null, null, null]);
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

describe("formatPoints", () => {
  it("has thousands separators", () => {
    expect(formatPoints(48256)).toBe("48,256");
    expect(formatPoints(0)).toBe("0");
  });
});

describe("whyUnranked", () => {
  it("says how many athletes a squad is missing (it needs four)", () => {
    expect(whyUnranked({ members: 3, points: 900 }, null)).toBe("1 more athlete to be ranked");
    expect(whyUnranked({ members: 1, points: 0 }, null)).toBe("3 more athletes to be ranked");
  });

  it("doesn't ask a full squad for more athletes when it only has no points", () => {
    expect(whyUnranked({ members: 6, points: 0 }, null)).toBe("No points yet");
  });

  it("asks for nothing any more once the month is over", () => {
    expect(whyUnranked({ members: 0, points: 0 }, "November 2026")).toBe("No points in November 2026");
    expect(whyUnranked({ members: 3, points: 900 }, "November 2026")).toBe("Fewer than 4 athletes");
  });

  it("tells an athlete how to get on the board, or that they chose not to be on it", () => {
    expect(whyUnranked({ members: null, points: 0 }, null)).toBe("One counted workout puts you on the board");
    expect(whyUnranked({ members: null, points: 420 }, null)).toBe("Hidden from the rankings");
  });
});

describe("standingsPlaceSchema", () => {
  it("accepts what the database returns", () => {
    expect(standingsPlaceSchema.safeParse(denver).success).toBe(true);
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

const row = (rank: number | null, name: string, points: number, more: Partial<LeaderboardRow> = {}): LeaderboardRow => ({
  rank, subject_id: name, name, avatar_path: null, city: "Denver, Colorado", country: "United States", points, members: null, is_ranked: rank !== null,
  is_me: false, previous_rank: null, points_to_next: null, total_ranked: 9, period_id: "2027-winter", period_name: "Winter 2027", period_kind: "season", ...more,
});

describe("raceOf", () => {
  const board = [row(1, "A", 900), row(2, "B", 700), row(3, "Me", 650, { is_me: true, points_to_next: 51 }), row(4, "C", 600)];

  it("puts me between the one ahead and the one behind", () => {
    expect(raceOf(board, false)).toMatchObject({ ahead: { row: { name: "B" }, words: "51 more to pass" }, behind: { row: { name: "C" }, words: "50 ahead of" }, level: null, at: 0.5 });
  });

  it("says how it ended once the season is over", () => {
    expect(raceOf(board, true)).toMatchObject({ ahead: { words: "50 behind" }, behind: { words: "50 ahead of" } });
  });

  it("has nobody ahead of first place, and nobody behind the last", () => {
    expect(raceOf([row(1, "Me", 900, { is_me: true }), row(2, "B", 700)], false)).toMatchObject({ ahead: null, behind: { words: "200 ahead of" }, at: null });
    expect(raceOf([row(1, "A", 900), row(2, "Me", 700, { is_me: true, points_to_next: 201 })], false)).toMatchObject({ ahead: { words: "201 more to pass" }, behind: null, at: null });
    expect(raceOf([row(1, "Me", 10, { is_me: true })], false)).toMatchObject({ ahead: null, behind: null, level: null });
  });

  it("knows who I share my place with", () => {
    const tie = [row(1, "A", 900), row(2, "B", 700), row(2, "Me", 700, { is_me: true, points_to_next: 201 }), row(4, "C", 600)];
    expect(raceOf(tie, false)).toMatchObject({ ahead: { row: { name: "A" } }, level: { name: "B" }, behind: { row: { name: "C" } } });
  });

  it("names nobody it hasn't read: only the server knows who is next", () => {
    // Place 50 is the last row of the page. Whoever is right above the many with my points isn't here.
    const many = [row(50, "Z", 400), row(60, "B", 100), row(60, "C", 100), row(60, "Me", 100, { is_me: true, points_to_next: 21 })];
    expect(raceOf(many, false)).toMatchObject({ ahead: { row: null, words: "21 more to pass" }, at: null });
  });

  it("is null when I have no place", () => {
    expect(raceOf([row(1, "A", 9), row(null, "Me", 0, { is_me: true })], false)).toBeNull();
  });
});

describe("excerpt", () => {
  const board = (total: number, me: number) => Array.from({ length: total }, (_, i) => row(i + 1, String(i + 1), 1000 - i, { is_me: i + 1 === me }));
  const shown = (rows: LeaderboardRow[], all = false, read = 50) => excerpt(rows, { from: 3, count: 5, all, read }).map((r) => (r === "break" ? "…" : r.name)).join(" ");

  it("shows the top, and me among the rows around me", () => {
    expect(shown(board(30, 16))).toBe("4 5 6 7 8 … 14 15 16 17 18");
    expect(shown(board(30, 30))).toBe("4 5 6 7 8 … 28 29 30");
  });

  it("has no break where I am close to the top, and never leaves out a single row", () => {
    expect(shown(board(30, 2))).toBe("4 5 6 7 8");
    expect(shown(board(30, 10))).toBe("4 5 6 7 8 9 10 11 12");
    expect(shown(board(30, 12))).toBe("4 5 6 7 8 9 10 11 12 13 14");
    expect(shown(board(30, 13))).toBe("4 5 6 7 8 … 11 12 13 14 15");
    expect(shown(board(9, 2))).toBe("4 5 6 7 8 9");
    expect(shown(board(10, 2))).toBe("4 5 6 7 8");
  });

  it("shows everything that was read, with a break before the rows around me", () => {
    expect(shown(board(9, 4), true)).toBe("4 5 6 7 8 9");
    const far = board(80, 70).filter((_, i) => i < 10 || Math.abs(i - 69) <= 2);
    expect(shown(far, true, 10)).toBe("4 5 6 7 8 9 10 … 68 69 70 71 72");
    expect(shown(board(15, 12), true, 10)).toBe("4 5 6 7 8 9 10 11 12 13 14 15");
  });
});
