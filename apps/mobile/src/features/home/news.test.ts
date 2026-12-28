import type { AchievementDefinition, CompetitionPeriod } from "@squad-six/shared";
import { describe, expect, it } from "vitest";
import type { Award } from "@/features/achievements/api";
import type { Recap } from "@/features/recaps/view";
import { newsOf, newsWords } from "./news";

const ME = { kind: "athlete", id: "me" } as const;
const SQUAD = { kind: "squad", id: "ours" } as const;
const award = (id: string, owner: Award["owner"] = ME, { kind = "monthly_award", at = "2026-12-09T12:00:00Z", period = "2026-11" } = {}): Award => ({
  award: { id, definition_key: id, criteria_version: 1, earned_at: at, period_id: period, scope: null, city_id: null, country_code: null, stats: {} },
  def: { key: id, name: id, kind, criteria: {}, sort: 0 } as unknown as AchievementDefinition,
  owner,
});
const period = (id: string, over: Partial<CompetitionPeriod> = {}): CompetitionPeriod => ({
  id, kind: id.length === 7 ? "month" : "season", starts_on: "2026-11-01", ends_on: "2026-11-30", today: "2026-12-26", days_left: 0,
  status: "final", final_at: "2026-12-15T12:00:00Z", ranked: true, titles: true, points_paused: false, ...over,
});
const all = () => true;
const recap = (by_week: number[]) => ({ kind: "athlete", period_id: "2026-fall", workouts: by_week.reduce((a, b) => a + b, 0), by_week }) as unknown as Recap;
const fall = period("2026-fall");
const november = period("2026-11", { final_at: "2026-12-09T12:00:00Z" });

describe("the one thing Home announces", () => {
  it("is my season when it is over, before the ones who won it", () => {
    const mine = recap([2, 0, 3]);
    expect(newsOf({ awards: [], recap: mine, periods: [november], isNew: all })).toEqual({ kind: "season", recap: mine });
    expect(newsOf({ awards: [award("Perfect Month")], recap: mine, periods: [], isNew: all })).toMatchObject({ kind: "awards" });
    // Looked at already, or nothing to look back on.
    expect(newsOf({ awards: [], recap: mine, periods: [fall], isNew: ({ id }) => id !== "recap:2026-fall" })).toEqual({ kind: "decided", period: fall });
    expect(newsOf({ awards: [], recap: recap([0, 0]), periods: [], isNew: all })).toBeNull();
  });
  it("is a title, mine before my squad's", () => {
    const mine = award("City Champion", ME, { kind: "championship", at: "2026-12-01T00:00:00Z" });
    const ours = award("City Champions", SQUAD, { kind: "championship" });
    expect(newsOf({ awards: [award("Perfect Month"), ours, mine], recap: null, periods: [fall], isNew: all })).toEqual({ kind: "title", award: mine });
    expect(newsOf({ awards: [award("Perfect Month"), ours], recap: null, periods: [fall], isNew: all })).toEqual({ kind: "title", award: ours });
  });
  it("is the best title of several from the same season: gold before silver, the country before the city", () => {
    const title = (name: string, place_rank: number, sort: number) => {
      const one = award(name, ME, { kind: "championship" });
      return { ...one, def: { ...one.def, criteria: { place_rank }, sort } };
    };
    const [city, country, second] = [title("City Champion", 1, 401), title("National Champion", 1, 404), title("National Runner-up", 2, 405)];
    const first = (...awards: Award[]) => newsOf({ awards, recap: null, periods: [], isNew: all });
    expect(first(city, second, country)).toEqual({ kind: "title", award: country });
    expect(first(second, city)).toEqual({ kind: "title", award: city });
  });
  it("is what else I earned, then what my squad did, the latest first", () => {
    const awards = [award("Perfect Month"), award("Unbroken Squad", SQUAD), award("25 Workouts", ME, { kind: "milestone", at: "2026-12-20T00:00:00Z" })];
    expect(newsOf({ awards, recap: null, periods: [fall], isNew: all })).toMatchObject({ kind: "awards", owner: ME, awards: [{ def: { name: "25 Workouts" } }, { def: { name: "Perfect Month" } }] });
    expect(newsOf({ awards: awards.slice(1, 2), recap: null, periods: [fall], isNew: all })).toMatchObject({ kind: "awards", owner: SQUAD });
  });
  it("is a season that was decided, then a month, when nothing of mine waits", () => {
    expect(newsOf({ awards: [], recap: null, periods: [november, fall], isNew: all })).toEqual({ kind: "decided", period: fall });
    expect(newsOf({ awards: [award("Perfect Month")], recap: null, periods: [november], isNew: ({ id }) => id === "2026-11" })).toEqual({ kind: "decided", period: november });
  });
  it("is nothing for practice, for what isn't decided, and for what has been seen", () => {
    const open = [period("2026-11", { titles: false }), period("2026-11", { titles: undefined }), period("2026-fall", { status: "closing" }), period("2026-12", { status: "active" })];
    for (const one of open) expect(newsOf({ awards: [], recap: null, periods: [one], isNew: all })).toBeNull();
    expect(newsOf({ awards: [award("Perfect Month")], recap: null, periods: [fall], isNew: () => false })).toBeNull();
  });
  it("goes away two weeks after the results", () => {
    const seen: string[] = [];
    newsOf({ awards: [], recap: null, periods: [fall], isNew: ({ earned_at }) => !!seen.push(earned_at) });
    expect(seen).toEqual([fall.final_at]);
  });
});

describe("its words", () => {
  const words = (awards: Award[], periods: CompetitionPeriod[] = [], recap: Recap | null = null) => newsWords(newsOf({ awards, recap, periods, isNew: all })!, "Early Birds");
  it("name one award, or count several", () => {
    expect(words([award("Most Consistent")])).toEqual({ title: "Most Consistent", line: "New in your trophy cabinet" });
    expect(words([award("Unbroken Squad", SQUAD)])).toEqual({ title: "Unbroken Squad", line: "New for Early Birds" });
    expect(words([award("A"), award("B")])).toEqual({ title: "2 new achievements", line: "A and B" });
    expect(words(["A", "B", "C", "D"].map((id) => award(id, SQUAD)))).toEqual({ title: "4 new for Early Birds", line: "A, B and 2 more" });
  });
  it("say whose title it is and when it was won", () => {
    expect(words([award("City Champion", ME, { kind: "championship", period: "2026-fall" })])).toEqual({ title: "City Champion", line: "Fall\u00a02026" });
    expect(words([award("City Champions", SQUAD, { kind: "championship", period: "2026-fall" })])).toEqual({ title: "City Champions", line: "Early Birds, Fall\u00a02026" });
  });
  it("say what a season was", () => {
    expect(words([], [], recap([2, 0, 3]))).toEqual({ title: "Your Fall 2026", line: "5 workouts in 2 weeks" });
    expect(words([], [], recap([0, 1])).line).toBe("1 workout");
  });
  it("say what was decided", () => {
    expect(words([], [fall])).toEqual({ title: "Fall 2026 is decided", line: "See the champions" });
    expect(words([], [november])).toEqual({ title: "November’s awards are out", line: "See who won them" });
  });
});
