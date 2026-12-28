import type { OnboardingStatus } from "@/features/onboarding/status";

/** Which screens there are: signed out, still in onboarding, or the app. */
export type Place = "out" | "setup" | "app";

/**
 * Where someone belongs, or null while that is not known yet. `last` is where they were before.
 *
 * Right after signing in the signed-out screens stay until the account has loaded. Going blank instead threw away
 * the screen resetting a password, and with it the message that the new one was not saved. On a fresh start
 * nothing is shown yet, so a member never sees the welcome screen flash by.
 */
export function placeFor(last: Place | null, now: { loading: boolean; signedIn: boolean; status: OnboardingStatus }): Place | null {
  if (now.loading) return null;
  if (!now.signedIn) return "out";
  if (now.status === "loading") return last === "out" ? "out" : null;
  // If the onboarding check failed (e.g. offline), the app is better than a dead end.
  return now.status === "needed" ? "setup" : "app";
}
