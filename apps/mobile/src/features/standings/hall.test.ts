import type { CompetitionPeriod, HallOfFameRow, LeaderboardRow } from "@squad-six/shared";
import { describe, expect, it } from "vitest";
import { comingOf, comingWords, isBoardOf, linesOf, openWords, seasonsOf, titleWords } from "./hall";

const title = (period_id: string, board: HallOfFameRow["board"], place_rank: number, subject_id: string, points: number | null = 1000): HallOfFameRow => ({
  period_id, period_name: { "2026-fall": "Fall 2026", "2026-summer": "Summer 2026", "2026-spring": "Spring 2026" }[period_id] ?? period_id,
  board, place_rank, subject_id, name: subject_id.toUpperCase(), avatar_path: null, points, place: "Denver",
});
const HALL = [
  title("2026-fall", "squads", 1, "mine", 61200), title("2026-fall", "squads", 2, "b"),
  title("2026-fall", "athletes", 1, "x"),
  title("2026-summer", "squads", 1, "b"), title("2026-summer", "squads", 2, "c"),
  title("2026-spring", "squads", 1, "mine"),
];
const squads = seasonsOf(HALL, "squads", ["me", "mine"]);

const row = (rank: number | null, subject_id: string, is_me = false) => ({ rank, subject_id, is_me, name: subject_id, points: 500 }) as LeaderboardRow;

const winter: CompetitionPeriod = { id: "2027-winter", kind: "season", starts_on: "2026-12-01", ends_on: "2027-02-28", today: "2026-12-26", days_left: 64, status: "active", final_at: "2027-03-15T12:00:00+00:00", ranked: true, titles: true };
const fall: CompetitionPeriod = { ...winter, id: "2026-fall", starts_on: "2026-09-01", ends_on: "2026-11-30", days_left: 0, status: "closing", final_at: "2026-12-15T12:00:00+00:00" };
const december: CompetitionPeriod = { ...winter, id: "2026-12", kind: "month", ends_on: "2026-12-31" };

describe("the seasons in the Hall of Fame", () => {
  it("keeps only those with a title on this board, and knows my squad", () => {
    expect(squads.map((s) => [s.name, s.podium.map((r) => `${r.rank} ${r.name}${r.is_me ? " (mine)" : ""}`)])).toEqual([
      ["Fall 2026", ["1 MINE (mine)", "2 B"]],
      ["Summer 2026", ["1 B", "2 C"]],
      ["Spring 2026", ["1 MINE (mine)"]],
    ]);
    expect(seasonsOf(HALL, "people", ["me", undefined]).map((s) => s.id)).toEqual(["2026-fall"]);
    expect(seasonsOf([], "squads", [])).toEqual([]);
  });

  const places = (...args: Parameters<typeof linesOf>) => linesOf(...args).map((r) => `${r.rank} ${r.subject_id}`);
  it("adds my own place to a season somebody else won", () => {
    expect(places(squads[1], [row(1, "b"), row(5, "mine", true)])).toEqual(["1 b", "2 c", "5 mine"]);
  });

  it("puts it in its order: a champion who hides their achievements isn't on the podium, but still sees their own place", () => {
    const [fall] = seasonsOf([title("2026-fall", "athletes", 2, "x"), title("2026-fall", "athletes", 3, "y")], "people", ["me"]);
    expect(places(fall, [row(1, "me", true), row(2, "x")])).toEqual(["1 me", "2 x", "3 y"]);
  });

  it("leaves it out where I'm on the podium, had no place, or was in another city then", () => {
    expect(places(squads[0], [row(1, "mine", true), row(2, "b")])).toEqual(["1 mine", "2 b"]);
    for (const board of [[row(1, "b"), row(null, "mine", true)], [row(1, "boise"), row(2, "mine", true)], [], undefined])
      expect(places(squads[1], board)).toEqual(["1 b", "2 c"]);
  });
});

describe("a season's final board", () => {
  it("belongs to these champions when they stand on it, also with one of them missing", () => {
    expect(isBoardOf(squads[1], [row(1, "b"), row(2, "c"), row(3, "d")])).toBe(true);
    expect(isBoardOf(squads[1], [row(2, "c"), row(3, "d")])).toBe(true);
  });

  it("is another city's when others are at its top, even if one of the champions came fifth there", () => {
    expect(isBoardOf(squads[1], [row(1, "boise"), row(5, "b")])).toBe(false);
    expect(isBoardOf(squads[1], [])).toBe(false);
  });
});

describe("what a champion won", () => {
  const [mine] = squads[0].podium;
  it("names the season, and counts from the second title on", () => {
    expect(titleWords(squads, mine, true)).toBe("Champions of Fall 2026, your second title");
    expect(titleWords([squads[1]], squads[1].podium[0], true)).toBe("Champions of Summer 2026");
    expect(titleWords(Array(3).fill(squads[1]), squads[1].podium[0], false)).toBe("Champion of Summer 2026, their third title");
    expect(titleWords(Array(12).fill(squads[1]), squads[1].podium[0], false)).toBe("Champion of Summer 2026, their 12th title");
  });
});

describe("what comes next", () => {
  it("is the season that is still being checked, then the one under way, never a month", () => {
    expect(comingOf([december, winter, fall], "season")?.id).toBe("2026-fall");
    expect(comingOf([december, winter, { ...fall, status: "final" }], "season")?.id).toBe("2027-winter");
    expect(comingOf([winter, december], "month")?.id).toBe("2026-12");
    expect(comingOf([december], "season")).toBeNull();
  });

  it("promises a title only where the server says that there is one", () => {
    expect(comingWords(fall)).toEqual({ title: "Fall 2026", value: "Champions on Dec 15" });
    expect(comingWords(winter)).toEqual({ title: "Next title", value: "64 days left" });
    expect(comingWords({ ...winter, titles: false })).toEqual({ title: "Winter 2027", value: "64 days left ∙ No titles this season" });
    expect(comingWords({ ...winter, ranked: false, titles: false })).toEqual({ title: "Winter 2027", value: "Practice until Feb 28" });
    expect(comingWords({ ...fall, titles: false }).value).toBe("Provisional until Dec 15 ∙ No titles this season");
    expect(comingWords({ ...winter, ranked: undefined, titles: undefined })).toEqual({ title: "Winter 2027", value: "64 days left" });
  });

  it("asks for a city first: without one it can't say that nobody has won", () => {
    expect(openWords(winter, { squads: true, area: null })).toEqual({ title: "Where is home?", line: "The Hall of Fame has the champions of your city and your country." });
  });

  it("says when the cup is won, as long as nobody has it", () => {
    const here = { squads: true, area: "Denver" };
    expect(openWords(winter, here).line).toBe("The cup for Denver goes to the squad with the most points when Winter 2027 ends on February 28.");
    expect(openWords(winter, { squads: false, area: "the United States" }).line).toBe("The cup for the United States goes to the athlete with the most points when Winter 2027 ends on February 28.");
    expect(openWords(fall, here)).toEqual({ title: "Soon decided", line: "Fall 2026 is over. The champions of Denver are named on December 15." });
    expect(openWords({ ...winter, ranked: false, titles: false }, here).line).toBe("Winter 2027 is for practice and has no titles. The cup for Denver waits for the first season that does.");
    expect(openWords({ ...winter, titles: false }, here).line).toBe("Winter 2027 has no titles. The cup for Denver waits for the first season that does.");
    for (const silent of [null, { ...winter, titles: undefined }]) expect(openWords(silent, here).line).toBe("The champions of a season are added here as soon as its results are final.");
  });
});
