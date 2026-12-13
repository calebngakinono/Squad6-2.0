import Constants from "expo-constants";
import { Linking } from "react-native";
import { Notice } from "@/components/notice";

/** Where the switch is, with this build's name ("Squad Six", or "S6 Staging" on a test build). */
export function heartRateSettingsPath(): string {
  return `Settings → Privacy & Security → Health → ${Constants.expoConfig?.name ?? "Squad Six"}`;
}

// Shown when a workout came from a watch but no heart rate can be read. iOS hides whether access was
// refused, so this names the likely cause and where to fix it, instead of a silent 0.
export function HeartRateAccessNotice() {
  return (
    <Notice
      tone="warning"
      message={`Squad Six can't see your heart rate, so watch workouts can't earn points. In ${heartRateSettingsPath()}, turn on Heart Rate.`}
      action={{ label: "Open Settings", onPress: () => void Linking.openSettings() }}
    />
  );
}
