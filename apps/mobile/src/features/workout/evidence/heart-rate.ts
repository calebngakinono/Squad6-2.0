import type { AttachedEvidence, HeartRateRecheck } from "@squad-six/shared";
import type { HeartRateSummary } from "./match";

// Heart rate from a watch is what verifies an imported workout. iOS never tells an app that heart-rate
// access is off: reading simply returns nothing. So when a workout came from a watch (which always
// measures heart rate during a workout) and none can be read, the likely cause is that access, and the
// app says so instead of quietly scoring 0. Pure: no Apple Health calls here.

/** Recorded on or by an Apple Watch ("Apple Watch", "Caleb's Apple Watch"). */
export function fromWatch(r: { device_name?: string | null; source_name?: string | null; deviceName?: string | null; sourceName?: string | null }): boolean {
  return [r.device_name, r.source_name, r.deviceName, r.sourceName].some((v) => !!v && /watch/i.test(v));
}

/** How long after a workout its heart rate can still be added (the server's limit too). */
export const RECHECK_DAYS = 7;

/** A watch record stored without heart rate, recent enough to add it now. */
export function canRecheckHeartRate(e: AttachedEvidence, workoutEndedAt: string | null, now = Date.now()): boolean {
  if (e.provider !== "healthkit" || e.hr_samples !== null || !fromWatch(e) || !workoutEndedAt) return false;
  return now - Date.parse(workoutEndedAt) < RECHECK_DAYS * 24 * 60 * 60 * 1000;
}

/** What is sent to add heart rate to that record. */
export function toHeartRateRecheck(e: AttachedEvidence, hr: HeartRateSummary): HeartRateRecheck {
  return { provider: e.provider, id: e.external_record_id, hr_samples: hr.samples, hr_minutes: hr.minutes, hr_min: hr.min, hr_avg: hr.avg, hr_max: hr.max };
}
