import {
  competitionPeriodSchema,
  hallOfFameRowSchema,
  leaderboardRowSchema,
  standingsPlaceSchema,
  type CompetitionPeriod,
  type HallOfFameRow,
  type LeaderboardBoard,
  type LeaderboardPeriod,
  type LeaderboardRow,
  type LeaderboardScope,
  type StandingsPlace,
} from "@squad-six/shared";
import { supabase } from "@/lib/supabase";

// Standings are computed by the server from the points ledger; the app only reads them.
// Squads rank by their home city, people by their own city.

type Schema<T> = { safeParse: (row: unknown) => { success: true; data: T } | { success: false } };

/** What the server sent, without the rows this version of the app can't read. */
const readable = <T>(schema: Schema<T>, rows: readonly unknown[] | null): T[] =>
  (rows ?? []).flatMap((row) => {
    const parsed = schema.safeParse(row);
    return parsed.success ? [parsed.data] : [];
  });

/** Where the athlete's own (individual) standings are centred: their own city; null without one. */
export async function loadMyAthletePlace(): Promise<StandingsPlace | null> {
  const { data, error } = await supabase.rpc("my_athlete_place");
  if (error) throw error;
  return readable(standingsPlaceSchema, data)[0] ?? null;
}

/** The city and country the athlete's standings are centred on; null until they have chosen a city. */
export async function loadMyStandingsPlace(): Promise<StandingsPlace | null> {
  const { data, error } = await supabase.rpc("my_standings_place");
  if (error) throw error;
  return readable(standingsPlaceSchema, data)[0] ?? null;
}

/**
 * One page of a board (four seasons, 2026-12-17): athletes or squads, in my squad, my city or my country,
 * for this month, last month, this season, all time or a past period. Always includes my own row and the
 * rows around it.
 */
export async function loadLeaderboard(
  board: LeaderboardBoard,
  scope: LeaderboardScope,
  period: LeaderboardPeriod,
  page = 0,
  pageSize = 50,
): Promise<LeaderboardRow[]> {
  const { data, error } = await supabase.rpc("leaderboard", { board, scope, period, page, page_size: pageSize });
  if (error) throw error;
  return readable(leaderboardRowSchema, data);
}

/** The season and the month of a day (the athlete's today without one): how long they run, and whether they are official and have titles. */
export async function loadCompetition(day?: string): Promise<CompetitionPeriod[]> {
  const { data, error } = await supabase.rpc("competition_now", day ? { on_date: day } : {});
  if (error) throw error;
  return readable(competitionPeriodSchema, data);
}

/** A season's champions in my city or my country, newest season first (hall_of_fame). */
export async function loadHallOfFame(scope: "city" | "country"): Promise<HallOfFameRow[]> {
  const { data, error } = await supabase.rpc("hall_of_fame", { scope });
  if (error) throw error;
  return readable(hallOfFameRowSchema, data);
}
