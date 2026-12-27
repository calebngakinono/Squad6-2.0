import { addDays, joinParts, periodById, seasonIdSchema, type LeaderboardRow, type MyWorkout, type Progress, type WeekGoalRow } from "@squad-six/shared";
import { isKept } from "@/features/history/log";
import { outcomeLabel } from "@/features/history/view";
import { raceOf, raceWords, whyUnranked } from "@/features/standings/view";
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

const shortPlace = (city?: string | null) => city?.split(",")[0]?.trim() || undefined;

/**
 * My squad's and my own line on the boards of my city this season, as the server ranks them: my place, and under the name how far
 * the next one is.
 */
export function competition(
  people: readonly LeaderboardRow[] | null,
  teams: readonly LeaderboardRow[] | null,
  progress: Pick<Progress, "period_name" | "season_points"> | null,
  squadId: string | undefined,
  fallback: string,
) {
  // Rows in a response refer to the same period, even when my row is absent.
  const id = [people?.[0]?.period_id, teams?.[0]?.period_id].find((p) => seasonIdSchema.safeParse(p).success) ?? fallback;
  const period = periodById(id);
  const me = people?.find((r) => r.is_me && r.period_id === id);
  const team = squadId ? teams?.find((r) => r.is_me && r.subject_id === squadId && r.period_id === id) : undefined;
  const city = shortPlace(me?.city);
  const teamCity = shortPlace(team?.city);
  const separate = !!me && !!team && city !== teamCity;
  const line = (row: LeaderboardRow, rows: readonly LeaderboardRow[], squads: boolean) => {
    const race = raceOf(rows, false);
    return { row, note: joinParts(separate && shortPlace(row.city), race ? raceWords(race, squads) : whyUnranked(row, null)) || undefined };
  };
  return {
    period,
    title: separate ? "City standings" : `${city ?? teamCity ?? "City"} standings`,
    squad: team ? line(team, teams!, true) : null,
    athlete: me ? line(me, people!, false) : null,
    // At a rollover a slow progress response may belong to another season.
    points: !me && progress?.period_name === period.name ? progress.season_points : null,
    /** Without a city there is nowhere to be ranked. */
    noCity: !!people && !me,
  };
}
