import { useState } from "react";
import { Button } from "@/components/button";
import { Notice } from "@/components/notice";
import { useSession } from "@/lib/session";
import { appleHealthAvailable } from "@/features/workout/evidence/healthkit";
import { heartRateSettingsPath } from "@/features/workout/heart-rate-access";
import { connectAppleHealth, hydrateWorkout } from "@/features/workout/store";
import { useWorkout } from "@/features/workout/use-workout";

// The onboarding screen for watch wearers ("watch_setup", 2026-12-13): opens Apple's Health permission
// sheet right after the account is made, so imported watch workouts arrive with their heart rate.
export function WatchSetupAction() {
  const { session } = useSession();
  const { health } = useWorkout();
  const [busy, setBusy] = useState(false);
  if (!appleHealthAvailable()) return null;
  if (health.connected) {
    return <Notice tone="success" message={`Apple Health is connected. To change what Squad Six can read: ${heartRateSettingsPath()}.`} />;
  }
  return (
    <Button
      label="Allow Apple Health"
      variant="secondary"
      busy={busy}
      accessibilityHint="Opens Apple's screen to choose what Squad Six can read"
      onPress={async () => {
        setBusy(true);
        try {
          // Onboarding runs before Home has set up the workout store for this account.
          if (session) await hydrateWorkout(session.user.id);
          await connectAppleHealth();
        } finally {
          setBusy(false);
        }
      }}
    />
  );
}
