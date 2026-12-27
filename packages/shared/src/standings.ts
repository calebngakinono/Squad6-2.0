import { z } from "zod";

// The standings as the server returns them. Squads rank by their home city, athletes by their own (Caleb, 2026-11-22). Totals come
// from the points ledger on the server.

/** The city and country the caller's standings are centred on. */
export const standingsPlaceSchema = z.object({
  city_id: z.number().int(),
  city: z.string(),
  country_code: z.string(),
  country: z.string(),
});
export type StandingsPlace = z.infer<typeof standingsPlaceSchema>;

/** A squad is ranked once it has this many current members. It earns points normally before that. */
export const MIN_RANKED_SQUAD_MEMBERS = 4;

/** The first competition season with points (four seasons a year since 2026-12-17). */
export const FIRST_SEASON_ID = "2026-winter";

// Boards since 2026-12-17: leaderboard(board, scope, period, page, page_size). No world or state boards.
export const LEADERBOARD_BOARDS = ["athletes", "squads"] as const;
export type LeaderboardBoard = (typeof LEADERBOARD_BOARDS)[number];
/** squad: athletes in my squad (athletes board only). */
export const LEADERBOARD_SCOPES = ["squad", "city", "country"] as const;
export type LeaderboardScope = (typeof LEADERBOARD_SCOPES)[number];
/** Named periods; a month id ("2026-11") or season id ("2027-winter") also works. */
export const LEADERBOARD_PERIODS = ["this_month", "last_month", "this_season", "all_time"] as const;
export type LeaderboardPeriod = (typeof LEADERBOARD_PERIODS)[number] | string;

export const leaderboardRowSchema = z.object({
  /** Shared on equal points; null = not ranked (no points yet, hidden, or a squad under 4 members). */
  rank: z.number().int().nullable(),
  subject_id: z.string(),
  name: z.string().nullable(),
  avatar_path: z.string().nullable().catch(null),
  city: z.string().nullable(),
  country: z.string().nullable(),
  points: z.number().int(),
  /** Squads only. */
  members: z.number().int().nullable(),
  is_ranked: z.boolean(),
  is_me: z.boolean(),
  /** Rank at the end of yesterday (null when the period isn't running or I had no rank). */
  previous_rank: z.number().int().nullable(),
  /** Only on my row: points needed to pass the row ranked just above. */
  points_to_next: z.number().int().nullable(),
  total_ranked: z.number().int(),
  period_id: z.string().nullable(),
  period_name: z.string(),
  period_kind: z.enum(["month", "season", "all_time"]),
});
export type LeaderboardRow = z.infer<typeof leaderboardRowSchema>;

/** hall_of_fame(scope): a season's champions (1st to 3rd) in my city or my country. */
export const hallOfFameRowSchema = z.object({
  period_id: z.string(),
  period_name: z.string(),
  board: z.enum(["athletes", "squads"]),
  place_rank: z.number().int().min(1).max(3),
  subject_id: z.string(),
  name: z.string().nullable(),
  avatar_path: z.string().nullable().catch(null),
  points: z.number().int().nullable(),
  place: z.string().nullable(),
});
export type HallOfFameRow = z.infer<typeof hallOfFameRowSchema>;

export type HallOfFameSeason = { periodId: string; name: string; squads: HallOfFameRow[]; athletes: HallOfFameRow[] };

/** Rows (newest season first, as the server orders them) grouped by season, keeping that order. */
export function groupHallOfFame(rows: readonly HallOfFameRow[]): HallOfFameSeason[] {
  const seasons: HallOfFameSeason[] = [];
  for (const r of rows) {
    let s = seasons.find((x) => x.periodId === r.period_id);
    if (!s) seasons.push((s = { periodId: r.period_id, name: r.period_name, squads: [], athletes: [] }));
    (r.board === "squads" ? s.squads : s.athletes).push(r);
  }
  return seasons;
}

export const PLACE_WORDS = { 1: "Champion", 2: "Runner-up", 3: "Third" } as const;

/**
 * competition_now(on_date): the season and the month a day belongs to, and what they count for. A server that doesn't send
 * `ranked` or `titles` yet says nothing about them: show no label and promise no title (docs/scoring-v2/frontend-integration.md).
 */
export const competitionPeriodSchema = z.object({
  id: z.string(),
  kind: z.enum(["month", "season"]),
  starts_on: z.string(),
  ends_on: z.string(),
  /** The athlete's own calendar day, in their home time zone. */
  today: z.string(),
  days_left: z.number().int(),
  /** closing: over, while late workouts and reviews are settled. */
  status: z.enum(["upcoming", "active", "closing", "final"]),
  final_at: z.string(),
  /** Off: practice. It never becomes official later. */
  ranked: z.boolean().optional(),
  titles: z.boolean().optional(),
  points_paused: z.boolean().optional(),
});
export type CompetitionPeriod = z.infer<typeof competitionPeriodSchema>;
