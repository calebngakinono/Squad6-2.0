import { z } from "zod";

// The scoring outcome for a finished workout, as read back from workout_scores. Computed entirely by
// the server (supabase/migrations/*_scoring_engine.sql); the app only displays it.

export const SCORE_STATUSES = ["accepted", "recorded", "needs_review", "merged", "rejected"] as const;
export const EVIDENCE_CATEGORIES = ["location", "motion", "heart_rate", "platform_record", "live_set_log"] as const;
export type EvidenceCategory = (typeof EVIDENCE_CATEGORIES)[number];

export const workoutScoreSchema = z.object({
  status: z.enum(SCORE_STATUSES),
  categories: z.array(z.string()),
  base: z.number().int(),
  verification: z.number().int(),
  performance: z.number().int(),
  factor: z.number(),
  total: z.number().int(),
  detail: z
    .object({
      reason: z.string().optional(),
      notes: z.array(z.string()).optional(),
      merged_workouts: z.number().optional(),
    })
    .loose(),
});
export type WorkoutScore = z.infer<typeof workoutScoreSchema>;

// The part of the rules that the app speaks about before a workout has been scored. The server keeps and applies them
// (scoring_rule_versions). A version that is written another way has null here, and then the app promises nothing.
export const scoringVersionSchema = z.object({
  /** From when on it applies; null while it is off. */
  active_from: z.string().nullable(),
  config: z
    .object({
      /** The shortest workout that earns points, by activity. */
      min_active_min: z.object({ default: z.number() }).catchall(z.number()),
      /** The share of a workout from another app that has to have heart rate. */
      categories: z.object({ heart_rate: z.object({ min_coverage: z.number() }) }),
    })
    .nullable()
    .catch(null),
});
export type ScoringVersion = z.infer<typeof scoringVersionSchema>;
export type ScoringRules = NonNullable<ScoringVersion["config"]>;

/** The rules for a workout that started then, or null when points weren't awarded yet. */
export function rulesAt(versions: readonly ScoringVersion[], started: Date): ScoringRules | null {
  const from = (v: ScoringVersion) => (v.active_from ? Date.parse(v.active_from) : Infinity);
  const on = versions.filter((v) => from(v) <= started.getTime()).sort((a, b) => from(b) - from(a));
  return on[0]?.config ?? null;
}
