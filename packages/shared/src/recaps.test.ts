import { describe, expect, it } from "vitest";
import { recapCard, recapFieldAvailable, trainedTime, type AthleteRecap, type RecapField, type SquadRecap } from "./recaps";

const me: AthleteRecap & { kind: "athlete" } = {
  kind: "athlete", period_id: "2026-fall", period_name: "Fall 2026", status: "final", points: 680, workouts: 4, active_days: 3,
  active_minutes: 185, weeks_active: 2, best_week: 3, top_activity: "strength", top_activity_name: "Calisthenics",
  city: "Denver", city_rank: 1, city_ranked: 12, country: "United States", country_rank: null, country_ranked: null,
  titles: ["Athlete of the Month · October 2026"],
};
const squad: SquadRecap & { kind: "squad" } = {
  kind: "squad", period_id: "2026-fall", period_name: "Fall 2026", status: "running", squad_id: "s", squad_name: "A", members: 4,
  points: 1850, workouts: 5, active_members: 2, active_minutes: 45, city: null, city_rank: null, city_ranked: null,
  country: null, country_rank: null, country_ranked: null, titles: [],
};
const name = (a: string, n: string | null) => n ?? a;
const all = (keys: RecapField[]) => new Set(keys);

describe("recapCard", () => {
  it("shows only what was chosen", () => {
    expect(recapCard(me, all(["points"]), name)).toEqual({ figures: [{ value: "680", label: "points" }], lines: [] });
  });
  it("shows every chosen number that exists, in order", () => {
    const card = recapCard(me, all(["points", "workouts", "days", "minutes", "best_week", "top_activity", "city_rank", "country_rank", "titles"]), name);
    expect(card.figures.map((f) => `${f.value} ${f.label}`)).toEqual(["680 points", "4 workouts", "3 training days", "3 h 5 min trained"]);
    expect(card.lines).toEqual(["Best week: 3 workouts", "Mostly Calisthenics", "#1 of 12 in Denver", "Athlete of the Month · October 2026"]);
  });
  it("leaves out what a squad recap doesn't have, and ranks without a city", () => {
    const card = recapCard(squad, all(["points", "members", "days", "city_rank", "titles"]), name);
    expect(card.figures.map((f) => f.value)).toEqual(["1,850", "2/4"]);
    expect(card.lines).toEqual([]);
    expect(recapFieldAvailable(squad, "city_rank")).toBe(false);
  });
});

describe("trainedTime", () => {
  it("hours and minutes", () => {
    expect(trainedTime(45)).toBe("45 min");
    expect(trainedTime(120)).toBe("2 h");
    expect(trainedTime(1505)).toBe("25 h 5 min");
  });
});
