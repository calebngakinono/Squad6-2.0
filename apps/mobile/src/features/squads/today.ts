import { addDays, joinParts, type SquadActivityRow, type WeekGoalRow } from "@squad-six/shared";
import type { Lamp } from "@/components/lantern-lake";
import type { MemberStatus, Portrait } from "@/components/squad-roster";
import { SQUAD_SIZE } from "@/features/goals/view";
import { minutesText } from "@/features/history/log";
import { activityLabel } from "@/features/history/view";
import type { TrainingState } from "@/features/home/presentation";

// Who in the squad has trained, today and this week, for every screen that shows it. Pure, so it is unit-tested. Only what the
// server says a teammate did: a rest day or a workout under way is known of nobody but me.

type Row = Pick<SquadActivityRow, "user_id" | "local_date" | "status" | "activity" | "activity_name" | "active_minutes">;

/** A workout that a review turned down counts for no day, as in the server's weekly count (squad_week_goals). */
const kept = (row: Pick<Row, "status">) => row.status !== "rejected";

export function memberStatus(mine: boolean, state: TrainingState, trained: boolean, available: boolean): MemberStatus {
  if (mine && state === "active") return "training";
  if (trained) return "done";
  if (mine && state === "rest") return "rest";
  return available ? "quiet" : "unknown";
}

/** "Gym ∙ 47 min", or how many when someone trained more than once. */
function whatTheyDid(rows: readonly Row[]): string {
  const [latest] = rows;
  return rows.length > 1 ? `${rows.length} workouts` : joinParts(activityLabel(latest.activity, latest.activity_name), minutesText(latest.active_minutes));
}

const said: Record<Exclude<MemberStatus, "done">, string | undefined> = { training: "Training now", rest: "Rest day", quiet: "Not yet", unknown: undefined };

type Today = {
  userId: string;
  avatars: Record<string, string | null | undefined>;
  /** What the squad did lately, newest first. Null when it couldn't be read. */
  activity: readonly Row[] | null;
  today: string;
  state: TrainingState;
};

/** The squad with what each member did today, mine first, and how many have trained. */
export function rosterToday(members: readonly { userId: string; name: string | null; role?: string }[], { userId, avatars, activity, today, state }: Today): { roster: Portrait[]; trained: number } {
  const did = new Map<string, Row[]>();
  for (const row of activity ?? []) if (row.local_date === today && kept(row)) did.set(row.user_id, [...(did.get(row.user_id) ?? []), row]);
  const roster = members
    .map((m): Portrait => {
      const mine = m.userId === userId;
      const workouts = did.get(m.userId);
      const status = memberStatus(mine, state, !!workouts, activity !== null);
      return { id: m.userId, name: m.name, mine, captain: m.role === "captain", path: avatars[m.userId], status, detail: status === "done" ? whatTheyDid(workouts!) : said[status] };
    })
    .sort((a, b) => Number(b.mine) - Number(a.mine));
  return { roster, trained: roster.filter((p) => did.has(p.id)).length };
}

/** A lantern for each of them in the same order, lit once they have trained, and a hook for each open place. */
export const lampsOf = (roster: readonly Pick<Portrait, "status">[]): Lamp[] =>
  Array.from({ length: SQUAD_SIZE }, (_, i) => (roster[i] ? (roster[i].status === "done" ? "lit" : "out") : "open"));

const COUNT = ["", "", "Both", "All three", "All four", "All five", "All six"];

/** Who in the squad has trained today, in a line. Null in a squad of one: there is nobody to compare with. */
export function squadTodayLine(trained: number, members: number): string | null {
  if (members < 2) return null;
  if (trained === 0) return "Nobody has trained yet today";
  return trained >= members ? `${COUNT[members]} of you trained today` : `${trained} of ${members} trained today`;
}

/** 0 for a Monday to 6 for a Sunday. */
export const dayOfWeek = (date: string): number => (new Date(`${date}T12:00:00Z`).getUTCDay() + 6) % 7;

export type WeekMark = "done" | "past" | "ahead";
export type SquadWeekRow = {
  id: string;
  name: string | null;
  mine: boolean;
  goal: number | null;
  /** Days trained this week as the server counts them. */
  days: number;
  /** Monday to Sunday. */
  marks: WeekMark[];
  /** Some of those days were before they joined: the squad only sees which days it has been together. */
  partly: boolean;
};

/**
 * The squad's week, day by day: my own first. The server owns how many days each has; which days those were comes from the
 * squad's workouts.
 */
export function squadWeek(goals: readonly WeekGoalRow[], activity: readonly Pick<Row, "user_id" | "local_date" | "status">[], today: string): SquadWeekRow[] {
  return goals.map((g) => {
    const trained = new Set(activity.filter((row) => row.user_id === g.user_id && kept(row)).map((row) => row.local_date));
    const marks = Array.from({ length: 7 }, (_, i): WeekMark => {
      const day = addDays(g.week_start, i);
      return trained.has(day) ? "done" : day < today ? "past" : "ahead";
    });
    return { id: g.user_id, name: g.display_name, mine: g.is_me, goal: g.weekly_goal, days: g.days_this_week, marks, partly: g.days_this_week > marks.filter((m) => m === "done").length };
  });
}

/** How far the squad is with the days its members set out to train. Nobody's extra day hides somebody else's missing one. */
export function together(week: readonly Pick<SquadWeekRow, "goal" | "days">[]): { days: number; goal: number } | null {
  const aims = week.filter((row): row is typeof row & { goal: number } => row.goal !== null);
  if (aims.length < 2) return null;
  return { days: aims.reduce((sum, row) => sum + Math.min(row.days, row.goal), 0), goal: aims.reduce((sum, row) => sum + row.goal, 0) };
}
