import { z } from "zod";

// Strength preferences as saved to the account (public.strength_prefs.prefs, see
// supabase/migrations/*_strength_prefs.sql): equipment, experience, weight unit, the strength setup
// (a weekly plan or the usual focus) and the plan session last started. The phone keeps its own copy;
// whatever comes back from the server is checked against this before it is used.

export const STRENGTH_GOALS = ["muscle", "strength", "general", "endurance"] as const;
export const STRENGTH_PLAN_DAYS = { min: 2, max: 6 } as const;
export const STRENGTH_BODYWEIGHT_EQUIPMENT = ["pullup_bar", "dip_bars", "bands", "rings", "parallettes", "vest"] as const;

export const strengthSetupSchema = z.discriminatedUnion("mode", [
  z.object({ mode: z.literal("plan"), goal: z.enum(STRENGTH_GOALS), days: z.int().min(STRENGTH_PLAN_DAYS.min).max(STRENGTH_PLAN_DAYS.max) }),
  // focus: a focus id from the app's list, or null for "pick my own exercises".
  z.object({ mode: z.literal("free"), focus: z.string().min(1).max(40).nullable() }),
]);

export const strengthProgressSchema = z.object({ index: z.int().min(0).max(100), at: z.number().nonnegative().finite() });

export const strengthPrefsSchema = z.object({
  access: z.enum(["gym", "dumbbells", "bodyweight"]),
  level: z.enum(["new", "experienced"]).nullable(),
  unit: z.enum(["kg", "lb"]).nullable(),
  setup: strengthSetupSchema.nullable(),
  progress: strengthProgressSchema.nullable(),
  /**
   * Training method (2026-12-18): Gym or Bodyweight (calisthenics), and a bodyweight athlete's equipment.
   * Optional so copies saved by older app versions still read; absent means Gym (or Bodyweight when
   * access is "bodyweight").
   */
  method: z.enum(["gym", "bodyweight"]).optional(),
  equipment: z.array(z.enum(STRENGTH_BODYWEIGHT_EQUIPMENT)).max(STRENGTH_BODYWEIGHT_EQUIPMENT.length).optional(),
});

export type StrengthPrefsPayload = z.infer<typeof strengthPrefsSchema>;

/** The account's row as read back: the preferences and when they were last changed. */
export const strengthPrefsRowSchema = z.object({ prefs: strengthPrefsSchema, updated_at: z.string() });
