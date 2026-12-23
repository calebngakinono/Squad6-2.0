import { z } from "zod";

// A summary of a workout recorded by another app or a watch, read from Apple Health (later Health
// Connect) after a Squad Six workout and attached as evidence. Mirrors the checks in
// supabase/migrations/*_workout_evidence.sql. Summaries only: no raw samples, no routes.

export const EVIDENCE_PROVIDERS = ["healthkit", "health_connect"] as const;
export type EvidenceProvider = (typeof EVIDENCE_PROVIDERS)[number];

/** Records written by Squad Six itself are not independent evidence. */
export const OWN_BUNDLE_ID = "com.squadsix.app";

const heartRate = z.number().min(25).max(250);

export const platformEvidenceSchema = z
  .object({
    provider: z.enum(EVIDENCE_PROVIDERS),
    id: z.string().min(1).max(100),
    source_name: z.string().max(100).nullable(),
    bundle_id: z.string().min(1).max(200),
    device_name: z.string().max(100).nullable(),
    activity: z.string().max(60).nullable(),
    start: z.iso.datetime(),
    end: z.iso.datetime(),
    user_entered: z.boolean(),
    /** The record's own active time, without pauses. */
    active_s: z.number().int().min(1).max(86_400).nullable(),
    distance_m: z.number().min(0).max(1_000_000).nullable(),
    energy_kcal: z.number().min(0).max(20_000).nullable(),
    hr_samples: z.number().int().min(0).nullable(),
    hr_minutes: z.number().int().min(0).max(720).nullable(),
    hr_min: heartRate.nullable(),
    hr_avg: heartRate.nullable(),
    hr_max: heartRate.nullable(),
  })
  .refine((e) => Date.parse(e.end) > Date.parse(e.start), "must end after it starts");
export type PlatformEvidence = z.infer<typeof platformEvidenceSchema>;

/** What the server stored, as read back for the workout summary. */
export const attachedEvidenceSchema = z.object({
  provider: z.enum(EVIDENCE_PROVIDERS),
  /** The record's id in Apple Health (to re-read its heart rate). */
  external_record_id: z.string(),
  source_name: z.string().nullable(),
  device_name: z.string().nullable(),
  started_at: z.string(),
  ended_at: z.string(),
  overlap: z.number(),
  /** Null when no heart rate came with the record (e.g. Apple Health's heart-rate access was off). */
  hr_samples: z.number().nullable(),
  hr_avg: z.number().nullable(),
});
export type AttachedEvidence = z.infer<typeof attachedEvidenceSchema>;

/**
 * Heart rate added later to a record that arrived without any (recheck_workout_heart_rate). Summaries
 * only, the same checks as the server's.
 */
export const heartRateRecheckSchema = z
  .object({
    provider: z.enum(EVIDENCE_PROVIDERS),
    id: z.string().min(1).max(100),
    hr_samples: z.number().int().min(1),
    hr_minutes: z.number().int().min(0).max(720),
    hr_min: heartRate,
    hr_avg: heartRate,
    hr_max: heartRate,
  })
  .refine((h) => h.hr_min <= h.hr_avg && h.hr_avg <= h.hr_max, "min, average and max out of order");
export type HeartRateRecheck = z.infer<typeof heartRateRecheckSchema>;
