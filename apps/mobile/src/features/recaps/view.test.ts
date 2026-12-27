import { athleteRecapSchema, joinParts, periodById, squadRecapSchema } from "@squad-six/shared";
import { describe, expect, it } from "vitest";
import { calendarOf, cardOf, choicesOf, chosenWith, detailsOf, endOf, FIRST_CHOICE, mainNumbers, openingOf, placesOf, seasonsSince, spokenOf, whoseOf, wordsOf, type Choice, type Recap } from "./view";

const place = { city: "Denver", city_rank: 2, city_ranked: 212, country: "United States", country_rank: 140, country_ranked: 5310 };
const me: Recap = {
  kind: "athlete", period_id: "2026-fall", status: "final", points: 9840, workouts: 46, active_days: 44, active_minutes: 2489,
  by_week: [2, 3, 4, 3, 5, 4, 2, 0, 3, 4, 5, 6, 4, 1], top_activity: "strength", top_activity_name: "Calisthenics", ...place,
};
const squad: Recap = {
  kind: "squad", period_id: "2027-winter", status: "running", squad_id: "s", squad_name: "Early Birds", members: 5, active_members: 1, points: 1, workouts: 1, active_minutes: 45,
  by_week: [0, 1, 0, 0], ...place, city: null, city_rank: null, city_ranked: null,
};

describe("the seasons to choose from", () => {
  it("go back to the one somebody signed up in", () => {
    expect(seasonsSince("2026-04-30", "2026-12-26").map((s) => s.id)).toEqual(["2027-winter", "2026-fall", "2026-summer", "2026-spring"]);
    expect(seasonsSince("2026-12-01", "2026-12-26").map((s) => s.id)).toEqual(["2027-winter"]);
  });

  it("begin with the last one for four weeks, then with the one that is on", () => {
    expect(openingOf("2026-12-01", "2026-09-10")).toBe("2026-fall");
    expect(openingOf("2026-12-28", null)).toBe("2026-fall");
    expect(openingOf("2026-12-29", null)).toBe("2027-winter");
    // There was no last one for somebody who signed up after it.
    expect(openingOf("2026-12-02", "2026-12-01")).toBe("2027-winter");
  });
});

describe("a season on the calendar", () => {
  it("has its months where they begin in its weeks", () => {
    // September 1 is a Tuesday, and November 30 a Monday with a week of its own.
    const { weeks, months } = calendarOf(periodById("2026-fall"));
    expect(weeks).toBe(14);
    expect(months.map((m) => m.name)).toEqual(["Sep", "Oct", "Nov"]);
    expect(months.map((m) => m.at * 14 * 7)).toEqual([1, 31, 62].map((day) => expect.closeTo(day)));
  });

  it("touches 13 or 14 weeks, like the server counts them", () => {
    const all = Array.from({ length: 30 }, (_, i) => ["winter", "spring", "summer", "fall"].map((type) => calendarOf(periodById(`${2026 + i}-${type}`)).weeks)).flat();
    expect([...new Set(all)].sort()).toEqual([13, 14]);
  });
});

describe("what it says", () => {
  const said = (r: Recap) => mainNumbers(r).map((f) => `${f.value} ${f.label}`);

  it("has the numbers every season has", () => {
    expect(said(me)).toEqual(["46 workouts", "9,840 points", "41 hours trained"]);
    expect(said(squad)).toEqual(["1 workout", "1 point", "45 minutes trained"]);
    expect(said({ ...me, active_minutes: 600 })[2]).toBe("10 hours trained");
  });

  it("names the best week, the last of several", () => {
    expect(detailsOf(me)).toEqual([
      { title: "Best week", value: "6 workouts", when: "November 16 to\u00a022" },
      { title: "Weeks with a workout", value: "13 of 14" },
      { title: "Training days", value: "44" },
      { title: "Trained most", value: "Calisthenics" },
    ]);
    expect(detailsOf({ ...me, by_week: [3, 1, 3] })[0].when).toBe("September 14 to\u00a020");
  });

  it("keeps the days of a week inside its season", () => {
    const best = (week: number) => detailsOf({ ...me, by_week: Array.from({ length: 14 }, (_, i) => (i === week ? 2 : 1)) })[0].when;
    expect(best(0)).toBe("September 1 to\u00a06");
    expect(best(4)).toBe("September 28 to\u00a0October\u00a04");
    expect(best(13)).toBe("November 30");
  });

  it("says who trained in a squad, and nothing about a week before there is one", () => {
    expect(detailsOf(squad).map((d) => `${d.title}: ${d.value}`)).toEqual(["Best week: 1 workout", "Weeks with a workout: 1 of 4", "Athletes who trained: 1"]);
    expect(detailsOf({ ...squad, by_week: [] }).map((d) => d.title)).toEqual(["Athletes who trained"]);
  });

  it("has a place only where somebody was ranked", () => {
    expect(placesOf(me)).toEqual([{ scope: "city", name: "Denver", rank: 2, of: 212 }, { scope: "country", name: "United States", rank: 140, of: 5310 }]);
    expect(placesOf(squad).map((p) => p.scope)).toEqual(["country"]);
    expect(placesOf({ ...me, city_rank: null, country_rank: null })).toEqual([]);
  });
});

describe("what goes on its picture", () => {
  const won = (...names: string[]) => names.map((name) => ({ id: name, name, artwork: "a" }));
  const titled = { recap: me, titles: won("City Champion", "Perfect Month"), ranked: true };
  const said = (chosen: readonly Choice[]) => wordsOf(cardOf(titled, chosen));

  it("is what there is, a line in its own words", () => {
    expect(choicesOf(titled).map((c) => c.chip)).toEqual([
      "Workouts", "Points", "Time", "Training days", "Best week", "Awards", "#2 of 212 in Denver", "#140 of 5,310 in the United States", "Mostly Calisthenics",
    ]);
    expect(choicesOf({ recap: squad, titles: won("City Champions"), ranked: true }).map((c) => c.chip)).toEqual([
      "Workouts", "Points", "Time", "Athletes", "Best week", "City Champions", "#140 of 5,310 in the United States",
    ]);
  });

  it("has no place in a season of practice", () => {
    expect(choicesOf({ ...titled, titles: [], ranked: false }).map((c) => c.key)).toEqual(["workouts", "points", "minutes", "days", "best", "activity"]);
  });

  it("begins without a place, because that says which city somebody is in", () => {
    expect(said(FIRST_CHOICE)).toEqual({ title: "City Champion", more: "Perfect Month", facts: mainNumbers(me), lines: [] });
  });

  it("is only what was chosen, in the order of the picture", () => {
    const { title, more, facts, lines } = said(["activity", "best", "city", "workouts"]);
    expect(facts.map((f) => `${f.value} ${f.label}`)).toEqual(["46 workouts", "6 in the best week"]);
    expect([title, more]).toEqual([null, null]);
    expect(lines).toEqual(["#2 of 212 in Denver", "Mostly Calisthenics"]);
  });

  it("names the best title, two more, and counts the others", () => {
    const of = (...names: string[]) => wordsOf(cardOf({ ...titled, titles: won(...names) }, ["titles"]));
    expect(of("City Champion")).toMatchObject({ title: "City Champion", more: null });
    expect(of("A", "B", "C", "D").more).toBe(joinParts("B", "C", "D"));
    expect(of("A", "B", "C", "D", "E", "F").more).toBe(joinParts("B", "C", "3 more"));
  });

  it("has room for three numbers: a fourth takes the place of the one chosen first", () => {
    const numbers = (chosen: readonly Choice[]) => said(chosen).facts.map((f) => f.label);
    const more = chosenWith(FIRST_CHOICE, "days");
    expect(numbers(more)).toEqual(["workouts", "points", "training days"]);
    expect(numbers(chosenWith(more, "best"))).toEqual(["workouts", "training days", "in the best week"]);
    expect(chosenWith(FIRST_CHOICE, "city")).toEqual([...FIRST_CHOICE, "city"]);
    expect(chosenWith(FIRST_CHOICE, "points")).toEqual(["minutes", "workouts", "titles"]);
  });

  it("doesn't carry what wasn't chosen", () => {
    expect(cardOf(titled, [])).toEqual({ season: "2026-fall", heights: [33, 50, 67, 50, 83, 67, 33, 0, 50, 67, 83, 100, 67, 17] });
    expect(cardOf({ recap: squad, titles: [], ranked: true }, ["points", "days", "city", "titles", "activity"])).toEqual({
      season: "2027-winter", running: true, heights: [0, 33, 0, 0], squad: { id: "s", name: "Early Birds" }, points: 1,
    });
  });

  it("says whose it is, and that it isn't over", () => {
    const of = (recap: Recap) => cardOf({ recap, titles: [], ranked: true }, []);
    expect([whoseOf(of(me)), whoseOf(of(me), "Maya"), whoseOf(of({ ...me, status: "running" }))]).toEqual(["", "Maya", "So far"]);
    expect(whoseOf(of(squad), "Maya")).toBe(joinParts("Early Birds", "so far"));
  });

  it("is said in one sentence", () => {
    expect(spokenOf(cardOf(titled, FIRST_CHOICE), "Maya")).toBe("Fall 2026, Maya, City Champion, Perfect Month, 46 workouts, 9,840 points, 41 hours trained");
    expect(spokenOf(cardOf({ recap: squad, titles: [], ranked: true }, ["country"]))).toBe("Winter 2027, Early Birds, so far, #140 of 5,310 in the United States");
  });
});

it("waits to be looked back on from the day after it", () => {
  expect(endOf(periodById("2026-fall"))).toEqual({ id: "recap:2026-fall", earned_at: "2026-12-01T00:00:00Z" });
});

it("reads what the server sends, also from one that doesn't know about weeks yet", () => {
  const { kind: _kind, by_week, ...row } = me;
  expect(athleteRecapSchema.parse({ ...row, by_week, titles: ["City Champion · Fall 2026"] })).toEqual({ ...row, by_week });
  expect(athleteRecapSchema.parse(row).by_week).toEqual([]);
  expect(squadRecapSchema.safeParse(row).success).toBe(false);
});
