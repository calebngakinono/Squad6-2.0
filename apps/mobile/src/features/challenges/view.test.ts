import { myChallengeSchema, type MyChallenge } from "@squad-six/shared";
import { describe, expect, it } from "vitest";
import { closingTime, joinErrorMessage, joining, joinLabel, levelsOf, nextStep, squadWords, timeLeft, weekWords, whyNot, type SquadChallenge, type TieredChallenge } from "./view";

const row = {
  challenge_id: "weekly-tiers-v1",
  title: "Weekly tiers",
  description: "You earn points for your highest level only.",
  week_start: "2026-12-21",
  week_ends_at: "2026-12-28T07:00:00Z",
  join_closes_at: "2026-12-23T01:00:00Z",
  joined: true,
  join_blocked: null,
  joined_next_week: false,
  accepted_workouts: 0,
  distance_m: {},
  tier: null,
  points: 0,
  squad_roster: null,
  squad_required: null,
  squad_qualified: null,
  scoring_on: true,
};
const tiered = (change: Partial<MyChallenge> = {}) =>
  myChallengeSchema.parse({
    ...row,
    kind: "individual_tiered",
    config: {
      tiers: [
        { tier: "gold", points: 120, measure: "distance_goal" },
        { tier: "bronze", points: 40, measure: "accepted_workouts", target: 3 },
        { tier: "silver", points: 80, measure: "accepted_workouts", target: 5 },
      ],
      distance_goals: [
        { key: "run", activities: ["run"], target: 25000 },
        { key: "walk_hike", activities: ["walk", "hike"], target: 40000 },
      ],
    },
    ...change,
  }) as TieredChallenge;
const squad = (change: Partial<MyChallenge> = {}) =>
  myChallengeSchema.parse({
    ...row,
    challenge_id: "squad-week-v1",
    title: "Squad week",
    kind: "squad_participation",
    config: { tier: "complete", points: 60, workouts_each: 3, share_num: 2, share_den: 3, min_roster: 2 },
    squad_roster: 6,
    squad_required: 4,
    squad_qualified: 0,
    ...change,
  }) as SquadChallenge;

describe("the levels", () => {
  it("say what each of them takes, the easiest first", () => {
    expect(levelsOf(tiered(), false).map((l) => [l.tier, l.goal])).toEqual([
      ["bronze", ["3 counted workouts"]],
      ["silver", ["5 counted workouts"]],
      ["gold", ["Run 25 km", "or walk and hike 40 km"]],
    ]);
    expect(levelsOf(tiered(), true)[2].goal).toEqual(["Run 15.5 mi", "or walk and hike 24.9 mi"]);
  });

  it("say how far I am, with a line for each way to a distance", () => {
    const [bronze, silver, gold] = levelsOf(tiered({ accepted_workouts: 2, distance_m: { run: 4260, walk_hike: 10000 } }), false);
    expect(bronze.progress).toEqual(["2 of 3 counted workouts"]);
    expect(silver.share).toBe(0.4);
    expect(gold.progress).toEqual(["Run 4.2 of 25 km", "or walk and hike 10 of 40 km"]);
    // The two don't add up: the nearer one counts.
    expect(gold.share).toBe(0.25);
    expect([bronze, silver, gold].some((l) => l.reached || l.best)).toBe(false);
  });

  it("never look finished before they are", () => {
    const [, , gold] = levelsOf(tiered({ distance_m: { run: 24990 } }), false);
    expect(gold.progress[0]).toBe("Run 24.9 of 25 km");
    expect(gold.left).toBe("0.1 km of running");
    expect(gold.reached).toBe(false);
  });

  it("follow the server about which one pays", () => {
    const silver = levelsOf(tiered({ accepted_workouts: 7, tier: "silver", points: 80 }), false);
    expect(silver.map((l) => [l.reached, l.best])).toEqual([[true, false], [true, true], [false, false]]);
    expect(silver[0].progress).toEqual(["3 of 3 counted workouts"]);
    // One long run is enough for gold. The levels below it are what they are.
    const gold = levelsOf(tiered({ accepted_workouts: 1, distance_m: { run: 25100 }, tier: "gold", points: 120 }), false);
    expect(gold.map((l) => [l.reached, Math.round(l.share * 100)])).toEqual([[false, 33], [false, 20], [true, 100]]);
  });

  it("are the ones the server sends, whatever they are called", () => {
    const one = tiered({ config: { distance_goals: [], tiers: [{ tier: "platinum", points: 200, measure: "accepted_workouts", target: 6 }] } } as Partial<MyChallenge>);
    expect(levelsOf(one, false)).toMatchObject([{ tier: "platinum", goal: ["6 counted workouts"] }]);
  });
});

describe("what comes next", () => {
  const next = (change: Partial<MyChallenge>, miles = false) => nextStep(levelsOf(tiered(change), miles));

  it("is the level after the one that pays", () => {
    expect(next({})).toBe("3 counted workouts to Bronze");
    expect(next({ accepted_workouts: 2 })).toBe("1 more counted workout to Bronze");
    expect(next({ accepted_workouts: 3, tier: "bronze" })).toBe("2 more counted workouts to Silver");
    expect(next({ accepted_workouts: 5, tier: "silver" })).toBe("25 km of running to Gold");
    expect(next({ accepted_workouts: 5, tier: "silver", distance_m: { run: 1000, walk_hike: 30000 } })).toBe("10 km of walking and hiking to Gold");
    expect(next({ accepted_workouts: 5, tier: "silver", distance_m: { run: 12000 } }, true)).toBe("8.1 miles of running to Gold");
  });

  it("is nothing after the last one", () => {
    expect(next({ accepted_workouts: 1, tier: "gold" })).toBe("Gold is yours this week");
  });
});

describe("the words over the page", () => {
  const saturday = new Date("2026-12-26T18:00:00Z");
  const shut = { joined: false, join_blocked: "join_window_closed" } as const;

  it("count down for whoever is in", () => {
    expect(weekWords([tiered({ accepted_workouts: 2 }), squad()], false, saturday)).toEqual({ title: "2 days left", line: "1 more counted workout to Bronze" });
    expect(weekWords([tiered(shut), squad({ accepted_workouts: 1 })], false, saturday).line).toBe("Your part: 1 of 3 counted workouts");
    expect(timeLeft(row.week_ends_at, new Date("2026-12-27T18:00:00Z"))).toBe("Last day");
    expect(timeLeft(row.week_ends_at, new Date(row.week_ends_at))).toBe("Week over");
  });

  it("say until when it is open for whoever isn't", () => {
    const closes = new Date(2026, 11, 22, 18);
    const words = (now: Date) => weekWords([tiered({ joined: false, join_closes_at: closes.toISOString() })], false, now).line;
    expect(words(new Date(2026, 11, 22, 9))).toMatch(/^Open to join until 6:00/);
    expect(words(new Date(2026, 11, 21, 9))).toMatch(/^Open to join until tomorrow at 6:00/);
  });

  it("point to next week once this one has closed", () => {
    expect(weekWords([tiered(shut)], false, saturday)).toEqual({ title: "Next week", line: "Join now and you’re in from Monday" });
    expect(weekWords([tiered({ ...shut, joined_next_week: true })], false, saturday)).toEqual({ title: "Next week", line: "You’re in from Monday" });
    expect(weekWords([], false, saturday)).toEqual({ title: "This week", line: null });
  });
});

describe("joining", () => {
  const shut = { joined: false, join_blocked: "join_window_closed" } as const;

  it("takes everything that is open in one tap, this week's first", () => {
    const all = [tiered({ joined: false }), squad({ joined: false })];
    expect(joining(all)).toMatchObject({ in: false, open: { week: "current", challenges: [{ title: "Weekly tiers" }, { title: "Squad week" }] } });
    expect(joining([tiered(), squad({ joined: false })]).open).toMatchObject({ week: "current", challenges: [{ title: "Squad week" }] });
  });

  it("offers next week when nothing is open any more, also to whoever is in this one", () => {
    expect(joining([tiered(), squad(shut)])).toMatchObject({ in: true, next: false, open: { week: "next", challenges: [{}, {}] } });
    expect(joining([tiered({ joined_next_week: true }), squad({ joined_next_week: true })])).toEqual({ in: true, next: true, open: null });
  });

  it("leaves out what takes a squad when I have none", () => {
    const alone = squad({ joined: false, join_blocked: "not_in_squad", squad_roster: null, squad_required: null, squad_qualified: null });
    expect(joining([tiered(shut), alone]).open?.challenges).toHaveLength(1);
    expect(whyNot(alone, false)).toBe("This one takes a squad.");
    expect(squadWords(alone)).toEqual({ squad: null, mine: null });
  });

  it("calls a single one by its name", () => {
    expect(joinLabel(["Weekly tiers", "Squad week"], "current")).toBe("Join this week’s challenges");
    expect(joinLabel(["Weekly tiers", "Squad week"], "next")).toBe("Join next week’s challenges");
    expect(joinLabel(["Squad week"], "current")).toBe("Join Squad week");
    expect(joinLabel(["Squad week"], "next")).toBe("Join Squad week next week");
  });

  it("says why I can't, once", () => {
    expect(whyNot(tiered(shut), false)).toBeNull();
    expect(whyNot(tiered(shut), true)).toBe("Joining for this week has closed.");
    expect(whyNot(squad({ joined: false, join_blocked: "joined_squad_mid_week" }), true)).toMatch(/after this week began/);
    expect(whyNot(squad(), true)).toBeNull();
    expect(closingTime(new Date(2026, 11, 22, 18).toISOString())).toMatch(/^Tuesday at 6:00/);
  });

  it("puts the server's refusals into plain words", () => {
    expect(joinErrorMessage({ message: "join_window_closed" })).toMatch(/just closed/);
    expect(joinErrorMessage({ message: "TypeError: Network request failed" })).toMatch(/offline/);
  });
});

describe("the squad's week", () => {
  it("says how many are needed and how many are done, and my own part", () => {
    expect(squadWords(squad())).toEqual({ squad: "4 of you are needed, nobody is done yet", mine: "Your part: 0 of 3 counted workouts" });
    expect(squadWords(squad({ squad_qualified: 1, accepted_workouts: 3 }))).toEqual({ squad: "4 of you are needed, 1 is done", mine: "Your part is done" });
    expect(squadWords(squad({ squad_qualified: 2, joined: false }))).toEqual({ squad: "4 of you are needed, 2 are done", mine: null });
  });

  it("says when they made it, with me or without me", () => {
    expect(squadWords(squad({ squad_qualified: 4, accepted_workouts: 3, tier: "complete", points: 60 }))).toEqual({ squad: "Your squad made it", mine: "60 points for you" });
    expect(squadWords(squad({ squad_qualified: 4, accepted_workouts: 2 })).mine).toBe("1 more counted workout and the 60 points are yours too");
  });

  it("says that a squad of one can't", () => {
    expect(squadWords(squad({ squad_roster: 1, squad_required: 1 }))).toEqual({ squad: "It takes at least 2 of you when the week begins", mine: null });
  });
});
