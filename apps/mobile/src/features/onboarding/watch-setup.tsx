import { useState } from "react";
import { Notice } from "@/components/notice";
import { useSession } from "@/lib/session";
import { appleHealthAvailable } from "@/features/workout/evidence/healthkit";
import { connectAppleHealth, hydrateWorkout } from "@/features/workout/store";
import { useWorkout } from "@/features/workout/use-workout";

// The onboarding screens for people with a watch or tracker (2026-12-13): Apple's Health permission sheet right
// after the account is made, so imported workouts arrive with their heart rate.

/** Whether this phone can still be asked, and how to ask. `ask` is false when Apple's sheet did not come up. */
export function useWatchSetup() {
  const { session } = useSession();
  const { health } = useWorkout();
  const [busy, setBusy] = useState(false);
  async function ask(): Promise<boolean> {
    setBusy(true);
    try {
      // Onboarding runs before Home has set up the workout store for this account.
      if (session) await hydrateWorkout(session.user.id);
      return await connectAppleHealth();
    } catch {
      return false;
    } finally {
      setBusy(false);
    }
  }
  return { canAsk: appleHealthAvailable() && !health.connected, busy, ask };
}

/** Shown once Apple's sheet has been answered. iOS keeps a "Don't Allow" to itself, so this doesn't claim more than it knows. */
export function WatchConnected() {
  const { health } = useWorkout();
  if (!appleHealthAvailable() || !health.connected) return null;
  return <Notice tone="success" message="Apple Health is set up. Squad Six reads only what you allowed." />;
}
