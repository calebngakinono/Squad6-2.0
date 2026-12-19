import { z } from "zod";

// Strength preferences as saved to the account (public.strength_prefs.prefs, see
// supabase/migrations/*_strength_prefs.sql): equipment, experience, weight unit, the training program
// setup and the program session last started. The phone keeps its own copy; whatever comes back from the
// server is checked against this before it is used.

/** What the program is built for (2026-12-18). "endurance" was "Tone and endurance"; it reads as fat loss. */
export const STRENGTH_GOALS = ["muscle", "strength", "fat_loss", "athletic", "general"] as const;
export const STRENGTH_LEVELS = ["beginner", "intermediate", "advanced"] as const;
export const STRENGTH_PLAN_DAYS = { min: 2, max: 6 } as const;
export const STRENGTH_MINUTES = [30, 45, 60, 75, 90] as const;
export const STRENGTH_SPLITS = ["auto", "full_body", "upper_lower", "ppl"] as const;
export const STRENGTH_PRIORITIES = ["chest", "back", "shoulders", "arms", "legs", "glutes", "core"] as const;
export const STRENGTH_LIMITATIONS = ["shoulder", "elbow", "wrist", "lower_back", "knee"] as const;
export const STRENGTH_BODYWEIGHT_EQUIPMENT = ["pullup_bar", "dip_bars", "bands", "rings", "parallettes", "vest"] as const;

const goal = z.preprocess((v) => (v === "endurance" ? "fat_loss" : v), z.enum(STRENGTH_GOALS));
/** Copies saved before three levels said "new" or "experienced". */
export const strengthLevelSchema = z.preprocess(
  (v) => (v === "new" ? "beginner" : v === "experienced" ? "intermediate" : v),
  z.enum(STRENGTH_LEVELS),
);

/**
 * The program setup. Older copies (a goal and a number of days, or the "no plan, just a focus" mode)
 * still read: missing fields take defaults, and the no-plan mode reads as no setup, so it is asked again.
 */
export const strengthSetupSchema = z.object({
  mode: z.literal("plan"),
  goal,
  days: z.int().min(STRENGTH_PLAN_DAYS.min).max(STRENGTH_PLAN_DAYS.max),
  /** The days of the week to train, 0 = Sunday … 6 = Saturday; as many as `days`. Absent: any days. */
  weekdays: z.array(z.int().min(0).max(6)).max(7).optional(),
  minutes: z.literal(STRENGTH_MINUTES).optional(),
  split: z.enum(STRENGTH_SPLITS).optional(),
  priorities: z.array(z.enum(STRENGTH_PRIORITIES)).max(2).optional(),
  limitations: z.array(z.enum(STRENGTH_LIMITATIONS)).max(STRENGTH_LIMITATIONS.length).optional(),
});

export const strengthProgressSchema = z.object({ index: z.int().min(0).max(100), at: z.number().nonnegative().finite() });

/** Most exercises kept in each override list (the whole preferences row is capped at 4 KB). */
export const STRENGTH_MAX_OVERRIDES = 12;
const exerciseIdSchema = z.string().min(1).max(40);

/**
 * The athlete's own changes to their program (2026-12-19): exercises always swapped for another, and
 * exercises left out because they hurt (with when, so the program can say so). Read leniently: a list this
 * version can't read counts as empty, never as an unreadable account copy.
 */
export const strengthOverridesSchema = z.object({
  swaps: z
    .record(exerciseIdSchema, exerciseIdSchema)
    .refine((r) => Object.keys(r).length <= STRENGTH_MAX_OVERRIDES)
    .catch({}),
  pain: z
    .array(z.object({ id: exerciseIdSchema, at: z.number().nonnegative().finite() }))
    .max(STRENGTH_MAX_OVERRIDES)
    .catch([]),
});

export const strengthPrefsSchema = z.object({
  access: z.enum(["gym", "dumbbells", "bodyweight"]),
  level: strengthLevelSchema.nullable().catch(null),
  unit: z.enum(["kg", "lb"]).nullable(),
  // A setup this version can't read counts as none (asked again), never as an unreadable account copy.
  setup: strengthSetupSchema.nullable().catch(null),
  progress: strengthProgressSchema.nullable(),
  /**
   * Training method (2026-12-18): Gym or Bodyweight (calisthenics), and a bodyweight athlete's equipment.
   * Optional so copies saved by older app versions still read; absent means Gym (or Bodyweight when
   * access is "bodyweight").
   */
  method: z.enum(["gym", "bodyweight"]).optional(),
  equipment: z.array(z.enum(STRENGTH_BODYWEIGHT_EQUIPMENT)).max(STRENGTH_BODYWEIGHT_EQUIPMENT.length).optional(),
  /** Optional: copies from older app versions have none. */
  overrides: strengthOverridesSchema.optional().catch(undefined),
});

export type StrengthPrefsPayload = z.infer<typeof strengthPrefsSchema>;

/** The account's row as read back: the preferences and when they were last changed. */
export const strengthPrefsRowSchema = z.object({ prefs: strengthPrefsSchema, updated_at: z.string() });
