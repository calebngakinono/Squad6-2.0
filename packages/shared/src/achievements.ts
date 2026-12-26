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

/** How far an athlete is: `done` of `total`, never more than all of it. */
export type Toward = { done: number; total: number; unit: "workouts" | "weeks" };

/** A stat or a criterion, if it is a number. */
export const statOf = (stats: Record<string, unknown>, key: string): number | null => {
  const v = stats[key];
  return typeof v === "number" && Number.isFinite(v) ? v : null;
};

/** How far I am toward a milestone or a run of weeks. Null for what isn't counted up to, and for a squad's: the server only counts mine. */
export function progressToward(d: AchievementDefinition, p: AchievementProgress): Toward | null {
  if (d.subject !== "athlete") return null;
  const workouts = d.kind === "milestone" ? statOf(d.criteria, "accepted_workouts") : null;
  if (workouts !== null) return { done: Math.min(p.accepted_workouts, workouts), total: workouts, unit: "workouts" };
  const weeks = d.kind === "consistency" ? statOf(d.criteria, "weeks_in_a_row") : null;
  return weeks === null ? null : { done: Math.min(p.weeks_in_a_row, weeks), total: weeks, unit: "weeks" };
}

export type NextAchievement = { def: AchievementDefinition; toward: Toward };

const left = ({ toward: { done, total } }: NextAchievement) => total - done;

/**
 * The nearest milestone or run of weeks not yet earned: the one with the fewest workouts or weeks still to go (ties go to
 * workouts). Null when none is left.
 */
export function nextAchievement(defs: readonly AchievementDefinition[], earned: ReadonlySet<string>, p: AchievementProgress): NextAchievement | null {
  const options = defs.flatMap((def) => {
    const toward = earned.has(def.key) ? null : progressToward(def, p);
    return toward && toward.done < toward.total ? [{ def, toward }] : [];
  });
  return options.sort((a, b) => left(a) - left(b) || (a.toward.unit === b.toward.unit ? 0 : a.toward.unit === "workouts" ? -1 : 1))[0] ?? null;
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

/** Cabinet sections, in display order. */
export const CABINET_SECTIONS: { title: string; kinds: AchievementKind[] }[] = [
  { title: "Championships", kinds: ["championship", "season_trophy"] },
  { title: "Monthly awards", kinds: ["monthly_award"] },
  { title: "Special", kinds: ["special"] },
  { title: "Consistency", kinds: ["consistency"] },
  { title: "Milestones", kinds: ["milestone"] },
];
