import { addDays, periodById, seasonIdSchema, type LeaderboardRow, type MyWorkout, type Progress, type SquadActivityRow, type WeekGoalRow } from "@squad-six/shared";
import type { MemberStatus, Portrait } from "@/components/squad-roster";
import { isKept } from "@/features/history/log";
import { outcomeLabel } from "@/features/history/view";
import type { ProgramDay } from "@/features/strength/schedule";
import type { LocalState } from "@/features/workout/machine";

// A persisted session always owns the action until its result has been viewed or dismissed.
export function trainingState(ready: boolean, local: LocalState | null, day?: ProgramDay["kind"]) {
  if (!ready) return "loading";
  if (local && local !== "cancelled") return local;
  return day ?? "setup";
}
export type TrainingState = ReturnType<typeof trainingState>;

export function resultLabel(score?: { status: string; total: number } | null) {
  if (score?.status === "accepted") return `+${outcomeLabel(score.status, score.total)}`;
  return outcomeLabel(score?.status, score?.total ?? 0);
}

// The weekly RPC owns the count. Never guess which days were completed from a count or
// draw a partially loaded history as the whole week. Local dates stay calendar dates.
export function completedDates(goal: Pick<WeekGoalRow, "week_start" | "days_this_week">, history: Pick<MyWorkout, "local_date" | "state">[] | null) {
  if (!history) return null;
  const end = addDays(goal.week_start, 7);
  // History includes rejected and expired sessions. Mirror squad_week_goals' eligible
  // rows for date marks only, then reconcile against its authoritative count below.
  const dates = new Set(history
    .filter(isKept)
    .map((w) => w.local_date)
    .filter((d) => d >= goal.week_start && d < end));
  return dates.size === goal.days_this_week ? [...dates] : null;
}

export function memberStatus(mine: boolean, state: TrainingState, logged: boolean, available: boolean): MemberStatus {
  if (mine && state === "active") return "training";
  if (logged) return "done";
  if (mine && state === "rest") return "rest";
  return available ? "quiet" : "unknown";
}

export function squadToday(rows: Pick<SquadActivityRow, "local_date" | "user_id">[], today: string) {
  return new Set(rows.filter((r) => r.local_date === today).map((r) => r.user_id));
}

type Today = {
  userId: string;
  avatars: Record<string, string | null | undefined>;
  /** Null when it couldn't be read. */
  activity: Pick<SquadActivityRow, "local_date" | "user_id">[] | null;
  today: string;
  state: TrainingState;
};

/** The squad with what each member did today, mine first, and how many have trained. */
export function rosterToday(members: readonly { userId: string; name: string | null }[], { userId, avatars, activity, today, state }: Today): { roster: Portrait[]; trained: number } {
  const trained = squadToday(activity ?? [], today);
  const roster = members
    .map((m) => ({ id: m.userId, name: m.name, mine: m.userId === userId, path: avatars[m.userId], status: memberStatus(m.userId === userId, state, trained.has(m.userId), activity !== null) }))
    .sort((a, b) => Number(b.mine) - Number(a.mine));
  return { roster, trained: roster.filter((p) => trained.has(p.id)).length };
}

type Board = Pick<LeaderboardRow, "is_me" | "subject_id" | "period_id" | "city" | "points_to_next" | "rank" | "is_ranked" | "points">;
type ProgressSummary = Pick<Progress, "period_name" | "season_points">;
const shortPlace = (city?: string | null) => city?.split(",")[0]?.trim() || undefined;
const entry = (row: Board, place?: string) => ({ points: row.points, rank: row.is_ranked ? row.rank : null, place });

export function competition(people: readonly Board[] | null, teams: readonly Board[] | null, progress: ProgressSummary | null, squadId: string | undefined, fallback: string) {
  // Rows in a response refer to the same period, even when my row is absent.
  const id = [people?.[0]?.period_id, teams?.[0]?.period_id].find((p) => seasonIdSchema.safeParse(p).success) ?? fallback;
  const period = periodById(id);
  const me = people?.find((r) => r.is_me && r.period_id === id);
  const team = squadId ? teams?.find((r) => r.is_me && r.subject_id === squadId && r.period_id === id) : null;
  const city = shortPlace(me?.city);
  const teamCity = shortPlace(team?.city);
  const separate = !!me && !!team && city !== teamCity;
  // At a rollover a slow progress response may belong to another season.
  const personal = progress?.period_name === period.name ? progress : null;
  return {
    period,
    title: separate ? "City standings" : `${city ?? teamCity ?? "City"} standings`,
    athlete: me ? entry(me, separate ? city : undefined) : personal ? { points: personal.season_points, rank: null, place: undefined } : null,
    squad: team ? entry(team, separate ? teamCity : undefined) : null,
    pointsToNext: me?.is_ranked && me.rank && me.rank > 1 ? me.points_to_next : null,
    hasAthleteRow: !!me,
  };
}
