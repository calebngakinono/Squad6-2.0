import { z } from "zod";
import { periodById } from "./seasons";

// Achievements and the trophy cabinet (v2 workstream 5). The server awards them (award_athlete_achievements,
// award_squad_achievements); the app only reads them. These replace the milestones the app used to work out
// on the phone. Definitions come from achievement_definitions, so thresholds live in one place.

export const ACHIEVEMENT_KINDS = ["milestone", "consistency", "special", "monthly_award", "season_trophy", "championship"] as const;
export type AchievementKind = (typeof ACHIEVEMENT_KINDS)[number];

export const achievementDefinitionSchema = z.object({
  key: z.string(),
  kind: z.enum(ACHIEVEMENT_KINDS),
  subject: z.enum(["athlete", "squad"]),
  exclusive: z.boolean(),
  name: z.string(),
  description: z.string(),
  criteria: z.record(z.string(), z.unknown()),
  criteria_version: z.number().int(),
  artwork: z.string(),
  sort: z.number().int(),
});
export type AchievementDefinition = z.infer<typeof achievementDefinitionSchema>;

/** One award, from athlete_achievements or squad_achievements. */
export const earnedAchievementSchema = z.object({
  id: z.string(),
  definition_key: z.string(),
  criteria_version: z.number().int(),
  earned_at: z.string(),
  period_id: z.string().nullable(),
  scope: z.string().nullable(),
  city_id: z.number().nullable(),
  country_code: z.string().nullable(),
  stats: z.record(z.string(), z.unknown()),
});
export type EarnedAchievement = z.infer<typeof earnedAchievementSchema>;

/** Rows as the database returns them; a row that doesn't fit is dropped, never guessed at. */
export function parseDefinitions(rows: unknown): AchievementDefinition[] {
  return (Array.isArray(rows) ? rows : []).flatMap((r) => {
    const p = achievementDefinitionSchema.safeParse(r);
    return p.success ? [p.data] : [];
  });
}
export function parseEarned(rows: unknown): EarnedAchievement[] {
  return (Array.isArray(rows) ? rows : []).flatMap((r) => {
    const p = earnedAchievementSchema.safeParse(r);
    return p.success ? [p.data] : [];
  });
}

/** achievement_progress(): my accepted workouts and my current run of weeks with at least two. */
export const achievementProgressSchema = z.object({
  accepted_workouts: z.number().int(),
  weeks_in_a_row: z.number().int(),
});
export type AchievementProgress = z.infer<typeof achievementProgressSchema>;

export type NextAchievement = { key: string; name: string; remaining: number; unit: "workouts" | "weeks" };

const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);

/**
 * The nearest athlete milestone or consistency achievement not yet earned: the one with the fewest workouts
 * or weeks still to go (ties go to workouts). Null when none is left.
 */
export function nextAchievement(
  defs: readonly AchievementDefinition[],
  earned: ReadonlySet<string>,
  p: AchievementProgress,
): NextAchievement | null {
  const options: NextAchievement[] = [];
  for (const d of defs) {
    if (d.subject !== "athlete" || earned.has(d.key)) continue;
    const workouts = d.kind === "milestone" ? num(d.criteria.accepted_workouts) : null;
    const weeks = d.kind === "consistency" ? num(d.criteria.weeks_in_a_row) : null;
    if (workouts !== null && workouts > p.accepted_workouts)
      options.push({ key: d.key, name: d.name, remaining: workouts - p.accepted_workouts, unit: "workouts" });
    if (weeks !== null && weeks > p.weeks_in_a_row) options.push({ key: d.key, name: d.name, remaining: weeks - p.weeks_in_a_row, unit: "weeks" });
  }
  return options.sort((a, b) => a.remaining - b.remaining || (a.unit === b.unit ? 0 : a.unit === "workouts" ? -1 : 1))[0] ?? null;
}

const STAT_LABELS: Record<string, (v: number) => string> = {
  accepted_workouts: (v) => `${v.toLocaleString("en-US")} ${v === 1 ? "workout" : "workouts"} that counted`,
  weeks_in_a_row: (v) => `${v} ${v === 1 ? "week" : "weeks"} in a row`,
  workouts_per_week: (v) => `at least ${v} workouts each week`,
  number: (v) => `Number ${v.toLocaleString("en-US")}`,
  limit: (v) => `of the first ${v.toLocaleString("en-US")}`,
  // Monthly awards
  points: (v) => `${v.toLocaleString("en-US")} points`,
  improvement: (v) => `${v.toLocaleString("en-US")} more points than the month before`,
  previous_points: (v) => `${v.toLocaleString("en-US")} points the month before`,
  active_days: (v) => `${v} ${v === 1 ? "day" : "days"} with a workout that counted`,
  weeks: (v) => `every week of the month (${v})`,
  workouts: (v) => `${v.toLocaleString("en-US")} ${v === 1 ? "workout" : "workouts"} that counted`,
  members: (v) => `${v} members`,
  competitors: (v) => `${v.toLocaleString("en-US")} ranked competitors`,
  co_winners: (v) => `Shared by ${v} winners (an exact tie)`,
};

/** The numbers behind an award as plain lines ("10 workouts that counted"), in a fixed order; unknown stats are left out. */
export function statLines(stats: Record<string, unknown>): string[] {
  return Object.keys(STAT_LABELS).flatMap((k) => {
    const v = num(stats[k]);
    return v === null ? [] : [STAT_LABELS[k](v)];
  });
}

/** The month or season an award is for: "October 2026", "Fall 2026". Null for achievements without one. */
export function awardPeriod({ period_id }: Pick<EarnedAchievement, "period_id">): string | null {
  try {
    return period_id ? periodById(period_id).name : null;
  } catch {
    return null;
  }
}

/** Where it was won, a city or a country, if it was won somewhere. */
export const awardPlace = ({ stats }: Pick<EarnedAchievement, "stats">): string | null =>
  typeof stats.place === "string" && stats.place ? stats.place : null;

/**
 * Where and when a monthly award (or later a championship) was won: "October 2026 · Denver",
 * "October 2026 · United States (national)", or just the month. Null for achievements without a period.
 */
export function awardContext(e: Pick<EarnedAchievement, "period_id" | "scope" | "stats">): string | null {
  const when = awardPeriod(e);
  const place = awardPlace(e);
  return when && place ? `${when} · ${place}${e.scope === "country" ? " (national)" : ""}` : when;
}

/** Cabinet sections, in display order. */
export const CABINET_SECTIONS: { title: string; kinds: AchievementKind[] }[] = [
  { title: "Championships", kinds: ["championship", "season_trophy"] },
  { title: "Monthly awards", kinds: ["monthly_award"] },
  { title: "Special", kinds: ["special"] },
  { title: "Consistency", kinds: ["consistency"] },
  { title: "Milestones", kinds: ["milestone"] },
];
