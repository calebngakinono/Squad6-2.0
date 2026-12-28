// Reference model of scoring v1 (docs/scoring-proposal.md). Used by tests only: compare-v1.ts runs random days through
// this and through the real database, so v1 results can't move by accident while v2 is built beside it.

export type Activity = "run" | "walk" | "hike" | "cycle" | "swim" | "strength" | "hiit" | "yoga" | "indoor_cardio" | "other";
export type Category = "location" | "motion" | "heart_rate" | "platform_record" | "live_set_log";
export type Workout = {
  activity: Activity;
  /** Minutes since midnight. */
  start: number;
  end: number;
  activeSeconds: number;
  categories: readonly Category[];
  /** Validated distance only. */
  km: number | null;
  /** Sets of a live log that counted. */
  sets: number;
};
export type Score = {
  status: "accepted" | "recorded" | "needs_review" | "merged";
  base: number;
  verification: number;
  performance: number;
  factor: number;
  total: number;
};

const BASE = 170;
const VERIFICATION = [0, 15, 25, 30];
const DAILY = [1, 0.5];
const MERGE_GAP = 120;
const SPEED_LIMIT: Partial<Record<Activity, number>> = { run: 25, walk: 12, hike: 12, cycle: 60 };

/**
 * Halves round up, with one exception that is part of v1. The database first works out minutes as active_seconds / 60 in
 * decimals. Below an hour, minutes ending in ...333 are cut off a little too low, so a performance of exactly 29.5
 * counts as 29.
 * v1 is never recalculated, so the model copies this. (v2 counts in whole seconds and has no such case.)
 */
const roundPerformance = (x: number, activeSeconds: number) => Math.floor(x + 0.5 + (activeSeconds < 3600 && activeSeconds % 3 === 2 ? -1e-9 : 1e-9));
const ramp = (x: number, zero: number, full: number) => Math.max(0, Math.min(1, (x - zero) / (full - zero)));

/** At least 6 sets over 60 % of the workout, not more than 3 in a minute, most gaps between 20 s and 10 min. */
export function setLogCounts(seconds: readonly number[], activeSeconds: number): boolean {
  const t = [...seconds].sort((a, b) => a - b);
  if (t.length < 6 || t[t.length - 1]! - t[0]! < 0.6 * activeSeconds) return false;
  const burst = Math.max(...t.map((a) => t.filter((b) => b >= a && b < a + 60).length));
  const gaps = t.slice(1).map((b, i) => b - t[i]!);
  return burst <= 3 && 2 * gaps.filter((g) => g >= 20 && g <= 600).length > gaps.length;
}

function intensity(activity: Activity, minutes: number, km: number | null, sets: number): number {
  if (activity === "strength") return 20 * ramp(sets, 8, 24);
  if (!km) return 0;
  if (activity === "run") return km >= 2 ? 20 * ramp(minutes / km, 8, 4.5) : 0;
  if (activity === "walk" || activity === "hike") return 20 * ramp((km / minutes) * 60, 4, 7);
  if (activity === "cycle") return 20 * ramp((km / minutes) * 60, 15, 32);
  if (activity === "swim") return 20 * ramp(minutes / (km * 10), 3.5, 1.75);
  return 0;
}

const tooFast = (w: Workout) => {
  const limit = SPEED_LIMIT[w.activity];
  return limit !== undefined && w.km !== null && w.activeSeconds > 0 && (w.km * 3600) / w.activeSeconds > limit;
};

/** One score per workout, in the order given. The day must be sorted by start. */
export function scoreDay(day: readonly Workout[]): Score[] {
  const groups: { activity: Activity; end: number; members: number[] }[] = [];
  let last: (typeof groups)[number] | null = null;
  day.forEach((w, i) => {
    const mergeable = w.categories.length > 0 && !tooFast(w);
    if (mergeable && last && last.activity === w.activity && w.start - last.end < MERGE_GAP) {
      last.end = Math.max(last.end, w.end);
      last.members.push(i);
      return;
    }
    const group = { activity: w.activity, end: w.end, members: [i] };
    groups.push(group);
    if (mergeable) last = group;
  });

  const out: Score[] = day.map(() => ({ status: "merged", base: 0, verification: 0, performance: 0, factor: 0, total: 0 }));
  let rank = 0;
  for (const g of groups) {
    const members = g.members.map((i) => day[i]!);
    const active = members.reduce((sum, m) => sum + m.activeSeconds, 0);
    const categories = members[0]!.categories.filter((c) => members.every((m) => m.categories.includes(c)));
    const score = out[g.members[0]!]!;
    if (members.some(tooFast)) {
      score.status = "needs_review";
    } else if (active < (g.activity === "hiit" ? 15 : 20) * 60 || categories.length === 0) {
      score.status = "recorded";
    } else {
      const factor = DAILY[rank++] ?? 0;
      const minutes = active / 60;
      const km = members.some((m) => m.km === null) ? null : members.reduce((sum, m) => sum + m.km!, 0);
      const verification = VERIFICATION[Math.min(categories.length, 3)]!;
      const sets = members.reduce((sum, m) => sum + m.sets, 0);
      const performance = roundPerformance(30 * ramp(Math.min(minutes, 60), 20, 60) + intensity(g.activity, minutes, km, sets), active);
      out[g.members[0]!] = {
        status: factor > 0 ? "accepted" : "recorded",
        base: BASE, verification, performance, factor,
        total: Math.floor((BASE + verification + performance) * factor + 0.5),
      };
    }
  }
  return out;
}
