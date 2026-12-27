import { z } from "zod";
import { seasonIdSchema } from "./seasons";

// Season recaps. The server adds up a season (season_recap, squad_season_recap), and nothing private is in one: no times, places,
// routes, heart rate, body or food data. Somebody who shares theirs chooses which of its numbers go on the picture.

const season = {
  period_id: seasonIdSchema,
  /** Over but not closed yet, its places are provisional. */
  status: z.enum(["running", "provisional", "final"]),
  points: z.number().int(),
  workouts: z.number().int(),
  active_minutes: z.number().int(),
  /** The workouts of each week (Monday to Sunday) the season touches, from its first to its last, or to this one while it runs. */
  by_week: z.array(z.number().int()).default([]),
  city: z.string().nullable(),
  city_rank: z.number().int().nullable(),
  city_ranked: z.number().int().nullable(),
  country: z.string().nullable(),
  country_rank: z.number().int().nullable(),
  country_ranked: z.number().int().nullable(),
};

export const athleteRecapSchema = z.object({
  ...season,
  active_days: z.number().int(),
  /** What I trained most. */
  top_activity: z.string().nullable(),
  top_activity_name: z.string().nullable(),
});
export type AthleteRecap = z.infer<typeof athleteRecapSchema>;

/** A squad's totals. No member's own numbers are in it. */
export const squadRecapSchema = z.object({
  ...season,
  squad_id: z.string(),
  squad_name: z.string(),
  members: z.number().int(),
  /** Everybody who trained with it, also somebody who has left since. */
  active_members: z.number().int(),
});
export type SquadRecap = z.infer<typeof squadRecapSchema>;
