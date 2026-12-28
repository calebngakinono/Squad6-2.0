import type { Outcome } from "@squad-six/shared";
import { describe, expect, it } from "vitest";
import { posterWords, shareCard } from "./share-card";

const gym = { activity: "strength", activity_name: null, active_seconds: 2820, local_date: "2026-12-25" };
const outcome = (kind: Outcome["kind"], points = 0): Outcome => ({ kind, points, reason: null, evidenceOpenUntil: null, personal: true });

describe("shareCard", () => {
  it("shows what the server decided", () => {
    expect(shareCard(gym, outcome("counted", 220))).toEqual({
      activity: "strength",
      name: undefined,
      active_minutes: 47,
      local_date: "2026-12-25",
      outcome: "counted",
      points: 220,
      distance_m: undefined,
      sets: undefined,
    });
    expect(shareCard({ ...gym, activity_name: "Calisthenics" }, outcome("counted", 90), { distance: 5200 })).toMatchObject({ name: "Calisthenics", distance_m: 5200 });
  });

  it("says how many sets each exercise had, if there were any", () => {
    expect(shareCard(gym, outcome("counted", 220), { sets: [4, 4, 3] })?.sets).toEqual([4, 4, 3]);
    expect(shareCard(gym, outcome("counted", 220), { sets: [] })?.sets).toBeUndefined();
  });

  it("claims no points where there are none", () => {
    expect(shareCard(gym, outcome("unverified"))).toMatchObject({ outcome: "unverified", points: 0 });
    expect(shareCard(gym, outcome("in_review"))).toMatchObject({ outcome: "other", points: 0 });
    expect(shareCard(gym, outcome("not_scored"))).toMatchObject({ outcome: "other", points: 0 });
  });

  it("has nothing to share before the result is known, or for a workout that wasn't kept", () => {
    for (const kind of ["scoring", "stuck", "merged", "expired", "rejected"] as const) expect(shareCard(gym, outcome(kind))).toBeNull();
    expect(shareCard(gym, null)).toBeNull();
  });
});

describe("posterWords", () => {
  const card = shareCard(gym, outcome("counted", 220))!;
  const read = (words: ReturnType<typeof posterWords>) => [words.figure, ...words.facts].map((f) => `${f.value} ${f.label}`);

  it("puts what it earned in the sky, and what was done under its name", () => {
    expect(read(posterWords({ ...card, sets: [4, 4, 3] }, true, 2))).toEqual(["220 points", "47 minutes", "3 exercises", "11 sets", "2 new bests"]);
    expect(read(posterWords({ ...card, points: 1, sets: [1] }, true, 1))).toEqual(["1 point", "47 minutes", "1 exercise", "1 set", "1 new best"]);
  });

  it("leads with the time when it earned nothing, and doesn't mention points", () => {
    expect(read(posterWords({ ...card, outcome: "unverified", points: 0, sets: [4] }, true))).toEqual(["47 minutes", "1 exercise", "4 sets"]);
    expect(read(posterWords({ ...card, active_minutes: 72, outcome: "other", points: 0 }, true))).toEqual(["1:12 hours"]);
    // The timer ran for 17 seconds.
    expect(read(posterWords({ ...card, active_minutes: 17 / 60, outcome: "other", points: 0 }, true))).toEqual(["17 seconds"]);
  });

  it("leads with how far it went", () => {
    const run = { ...card, activity: "run", distance_m: 8078 };
    expect(read(posterWords(run, true))).toEqual(["5.02 miles", "47 minutes", "220 points"]);
    expect(read(posterWords(run, false))).toEqual(["8.08 kilometers", "47 minutes", "220 points"]);
  });
});
