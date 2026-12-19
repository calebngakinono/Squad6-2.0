import {
  athleteStandingSchema,
  hallOfFameRowSchema,
  type HallOfFameRow,
  leaderboardRowSchema,
  type LeaderboardBoard,
  type LeaderboardPeriod,
  type LeaderboardRow,
  type LeaderboardScope,
  squadStandingSchema,
  standingsPlaceSchema,
  type AthleteStanding,
  type SquadStanding,
  type StandingsPlace,
  type StandingsScope,
} from "@squad-six/shared";
import { supabase } from "@/lib/supabase";

// Standings are computed by the server from the points ledger; the app only reads them.
// Squads rank by their home city, people by their own city.

/** People ranked by their own season points (name, city and points only). */
export async function loadAthleteStandings(season: number, scope: StandingsScope, maxRows = 50): Promise<AthleteStanding[]> {
  const { data, error } = await supabase.rpc("athlete_standings", { season, scope, max_rows: maxRows });
  if (error) throw error;
  return (data ?? []).flatMap((row) => {
    const parsed = athleteStandingSchema.safeParse(row);
    return parsed.success ? [parsed.data] : [];
  });
}

/** Where the athlete's own (individual) standings are centred: their own city; null without one. */
export async function loadMyAthletePlace(): Promise<StandingsPlace | null> {
  const { data, error } = await supabase.rpc("my_athlete_place");
  if (error) throw error;
  const parsed = standingsPlaceSchema.safeParse(data?.[0]);
  return parsed.success ? parsed.data : null;
}

export async function loadSquadStandings(season: number, scope: StandingsScope, maxRows = 50): Promise<SquadStanding[]> {
  const { data, error } = await supabase.rpc("squad_standings", { season, scope, max_rows: maxRows });
  if (error) throw error;
  return (data ?? []).flatMap((row) => {
    const parsed = squadStandingSchema.safeParse(row);
    return parsed.success ? [parsed.data] : [];
  });
}

/** The signed-in athlete's own points this season. */
export async function loadMySeasonPoints(season: number): Promise<number> {
  const { data, error } = await supabase.rpc("my_season_points", { season });
  if (error) throw error;
  return data ?? 0;
}

/** The city and country the athlete's standings are centred on; null until they have chosen a city. */
export async function loadMyStandingsPlace(): Promise<StandingsPlace | null> {
  const { data, error } = await supabase.rpc("my_standings_place");
  if (error) throw error;
  const parsed = standingsPlaceSchema.safeParse(data?.[0]);
  return parsed.success ? parsed.data : null;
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
  return (data ?? []).flatMap((row) => {
    const parsed = leaderboardRowSchema.safeParse(row);
    return parsed.success ? [parsed.data] : [];
  });
}

/** A season's champions in my city or my country, newest season first (hall_of_fame). */
export async function loadHallOfFame(scope: "city" | "country"): Promise<HallOfFameRow[]> {
  const { data, error } = await supabase.rpc("hall_of_fame", { scope });
  if (error) throw error;
  return (data ?? []).flatMap((row) => {
    const parsed = hallOfFameRowSchema.safeParse(row);
    return parsed.success ? [parsed.data] : [];
  });
}

/** Whether a month's or season's results are final (closed by the server). */
export async function loadPeriodFinalized(periodId: string): Promise<boolean> {
  const { data, error } = await supabase.from("competition_periods").select("finalized_at").eq("id", periodId).maybeSingle();
  if (error) throw error;
  return !!data?.finalized_at;
}
