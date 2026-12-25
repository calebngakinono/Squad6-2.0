import type { Outcome } from "@squad-six/shared";
import { describe, expect, it } from "vitest";
import { shareCard } from "./share-card";

const gym = { activity: "strength", activity_name: null, active_seconds: 2820, local_date: "2026-12-25" };
const outcome = (kind: Outcome["kind"], points = 0): Outcome => ({ kind, points, reason: null, evidenceOpenUntil: null, personal: true });

describe("shareCard", () => {
  it("shows what the server decided", () => {
    expect(shareCard(gym, outcome("counted", 220))).toEqual({
      card: { activity: "strength", name: undefined, active_minutes: 47, local_date: "2026-12-25", outcome: "counted", points: 220, distance_m: undefined },
      note: undefined,
    });
    expect(shareCard({ ...gym, activity_name: "Calisthenics" }, outcome("counted", 90), 5200)?.card).toMatchObject({ name: "Calisthenics", distance_m: 5200 });
  });

  it("says why there are no points", () => {
    expect(shareCard(gym, outcome("unverified"))).toMatchObject({ card: { outcome: "unverified", points: 0 }, note: undefined });
    expect(shareCard(gym, outcome("in_review"))).toMatchObject({ card: { outcome: "other" }, note: "In review, no points yet" });
    expect(shareCard(gym, outcome("not_scored"))).toMatchObject({ card: { outcome: "other" }, note: "No points" });
  });

  it("has nothing to share before the result is known, or for a workout that wasn't kept", () => {
    for (const kind of ["scoring", "stuck", "merged", "expired", "rejected"] as const) expect(shareCard(gym, outcome(kind))).toBeNull();
    expect(shareCard(gym, null)).toBeNull();
  });
});
