import type { WeekGoalRow } from "@squad-six/shared";

// What Home's track says, worked out from real data only: the season's week, a one-sentence read of my
// week, and the squad's lanes. Pure, so it is unit-tested.

/** Weeks in a season as Home counts them (the last days of December belong to week 52). */
export const SEASON_WEEKS = 52;

/** The season week (1–52) a date falls in: day of the year, seven days a week. */
export function seasonWeek(date: Date): number {
  const start = new Date(date.getFullYear(), 0, 1);
  const day = Math.floor((new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime() - start.getTime()) / 86_400_000);
  return Math.min(SEASON_WEEKS, Math.floor(day / 7) + 1);
}

const WORDS = ["Zero", "One", "Two", "Three", "Four", "Five", "Six", "Seven"];

/**
 * Home's headline, two short lines: the week, then my week in two or three words. Encouraging, never
 * shaming: no days yet is "Your move.", not a warning.
 */
export function headline(week: number, me: { days: number; goal: number | null } | null): [string, string] {
  const first = `Week ${week}.`;
  if (!me) return [first, "Let's go."];
  if (me.goal !== null && me.days >= me.goal) return [first, "Goal done."];
  if (me.days === 0) return [first, "Your move."];
  return [first, `${WORDS[Math.min(me.days, 7)]} down.`];
}

export type Lane =
  | { kind: "athlete"; key: string; number: number; name: string; isMe: boolean; days: number; goal: number | null; segments: number; label: string; spoken: string }
  | { kind: "open"; key: string; number: number };

/**
 * The squad's lanes: me in lane 1, teammates by days trained this week, then open lanes up to six while
 * the squad has seats (none without a squad). A lane has one segment per day of the goal (seven without
 * one), filled per day trained; the goal line is its end.
 */
export function lanes(rows: readonly WeekGoalRow[], seats: number): Lane[] {
  const me = rows.filter((r) => r.is_me);
  const others = rows.filter((r) => !r.is_me).sort((a, b) => b.days_this_week - a.days_this_week || (a.display_name ?? "").localeCompare(b.display_name ?? ""));
  const out: Lane[] = [...me, ...others].map((r, i) => {
    const name = r.is_me ? "You" : r.display_name?.trim().split(/\s+/)[0] || "Athlete";
    const goal = r.weekly_goal;
    const label = goal === null ? `${r.days_this_week} ${r.days_this_week === 1 ? "day" : "days"}` : `${Math.min(r.days_this_week, 99)} of ${goal}`;
    return {
      kind: "athlete",
      key: r.user_id,
      number: i + 1,
      name,
      isMe: r.is_me,
      days: r.days_this_week,
      goal,
      segments: Math.min(7, goal ?? 7),
      label,
      spoken: `Lane ${i + 1}, ${r.is_me ? "you" : name}, ${goal === null ? `${label} trained, no weekly goal` : `${label} days this week${r.days_this_week >= goal ? ", goal reached" : ""}`}`,
    };
  });
  const taken = out.length;
  for (let n = taken + 1; n <= Math.min(6, taken + seats); n++) out.push({ kind: "open", key: `open-${n}`, number: n });
  return out;
}
