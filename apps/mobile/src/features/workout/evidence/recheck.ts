import type { AttachedEvidence } from "@squad-six/shared";
import { recheckHeartRate } from "../transport";
import { toHeartRateRecheck } from "./heart-rate";
import { appleHealth, requestAppleHealth } from "./healthkit";
import { summarizeHeartRate } from "./match";

export type RecheckResult = "added" | "no_heart_rate";

/**
 * Reads Apple Health's heart rate again for a watch record that arrived without any, and sends it. The
 * server rescores the workout by the usual rules. "no_heart_rate": still none readable (access is off).
 */
export async function recheckWorkoutHeartRate(serverSessionId: string, e: AttachedEvidence): Promise<RecheckResult> {
  const span = { start: Date.parse(e.started_at), end: Date.parse(e.ended_at) };
  await requestAppleHealth(); // Apple's sheet if it was never shown; otherwise returns at once
  const samples = await appleHealth.heartRate(span).catch(() => []);
  const hr = summarizeHeartRate(samples, span);
  if (!hr) return "no_heart_rate";
  try {
    await recheckHeartRate(serverSessionId, toHeartRateRecheck(e, hr));
  } catch (err) {
    if ((err as Error).message !== "already_has_heart_rate") throw err; // a retry after it went through
  }
  return "added";
}
