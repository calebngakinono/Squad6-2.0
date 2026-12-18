import { z } from "zod";

// Season standings as returned by squad_standings() and athlete_standings() (supabase/migrations).
// Squads rank by their home city; athletes by their own city (Caleb, 2026-11-22). City, country or world.
// Totals are derived from the points ledger on the server.

export const STANDINGS_SCOPES = ["city", "country", "world"] as const;
export type StandingsScope = (typeof STANDINGS_SCOPES)[number];

export const squadStandingSchema = z.object({
  /** Null until the squad has enough members to be ranked. */
  rank: z.number().int().nullable(),
  squad_id: z.string(),
  name: z.string(),
  city: z.string(),
  country: z.string().nullable(),
  /** Everything the squad's members earned while in it this season. */
  points: z.number().int(),
  members: z.number().int(),
  is_ranked: z.boolean(),
  is_mine: z.boolean(),
});
export type SquadStanding = z.infer<typeof squadStandingSchema>;

/** One athlete on the individual board: a name, a city, points, a profile picture and their id (opens their Social profile). */
export const athleteStandingSchema = z.object({
  /** Null for the caller's own row while they have no points yet. */
  rank: z.number().int().nullable(),
  display_name: z.string().nullable(),
  city: z.string().nullable(),
  points: z.number().int(),
  is_me: z.boolean(),
  /** Their current profile picture (avatars bucket), if any. */
  avatar_path: z.string().nullable().catch(null),
  user_id: z.string().nullable().catch(null),
});
export type AthleteStanding = z.infer<typeof athleteStandingSchema>;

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

/** The first year Squad Six has standings for (legacy, year-based boards in installed builds). */
export const FIRST_SEASON = 2026;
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
