import { Button } from "@/components/button";
import { T } from "@/components/screen-text";
import { checkHealthEvidence, connectAppleHealth, type HealthSnapshot } from "../store";

// What Apple Health has on a finished workout: the record that was matched to it, or how to get one.
export function HealthRecord({ health }: { health: HealthSnapshot }) {
  const { connected, status, attached } = health;
  if (!connected) {
    return (
      <>
        <T tone="textSecondary">Wore a watch or used another app? Connect Apple Health and Squad Six adds that workout to this one. It only reads workouts and heart rate.</T>
        <Button label="Connect Apple Health" variant="secondary" onPress={() => void connectAppleHealth()} />
      </>
    );
  }
  if (status === "none") {
    return (
      <>
        <T tone="textSecondary" accessibilityLiveRegion="polite">
          No matching workout in Apple Health yet. A watch can take a while to sync, so Squad Six looks again for the next 7 days.
        </T>
        <Button label="Check again" variant="secondary" onPress={() => void checkHealthEvidence()} />
      </>
    );
  }
  return (
    <T tone="textSecondary" accessibilityLiveRegion="polite">
      {status === "attached"
        ? `Matched with a workout from ${attached?.source_name ?? "another app"}${attached ? `, which covers ${Math.round(attached.overlap * 100)}% of this one` : ""}. Synced from Apple Health after the workout.`
        : status === "closed"
          ? "A workout from Apple Health can no longer be added to this one."
          : "Looking in Apple Health…"}
    </T>
  );
}
