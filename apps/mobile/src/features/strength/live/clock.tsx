import { Pressable, StyleSheet } from "react-native";
import { Icon } from "@/components/icon";
import { T } from "@/components/screen-text";
import { formatDuration, stateOf } from "@/features/workout/machine";
import { liveSeconds, transitionWorkout } from "@/features/workout/store";
import { useNow, useWorkout } from "@/features/workout/use-workout";
import { haptic } from "@/lib/haptics";
import { useTheme } from "@/theme/theme";
import { radius, size, space, state } from "@/theme/tokens";

// The workout's time in the middle of the header, in sight however far down the screen is. A tap stops it, another goes on.
export function WorkoutClock() {
  const t = useTheme();
  const { workout } = useWorkout();
  const running = !!workout && stateOf(workout.events) === "active";
  const now = useNow(running, workout?.events.at(-1)?.at);
  if (!workout) return null;
  const seconds = liveSeconds(workout, now);
  const color = running ? t.color.text : t.color.warning;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${running ? "" : "Paused. "}Active time ${Math.floor(seconds / 60)} minutes ${seconds % 60} seconds`}
      accessibilityHint={running ? "Pauses the workout" : "Goes on with the workout"}
      hitSlop={space.sm}
      onPress={() => {
        haptic.select();
        transitionWorkout(running ? "pause" : "resume");
      }}
      style={({ pressed }) => [styles.clock, { backgroundColor: t.color.surfaceRaised }, pressed && styles.pressed]}
    >
      <Icon name={running ? "pause.fill" : "play.fill"} size={12} color={color} />
      <T variant="metric" numeric maxFontSizeMultiplier={1} style={{ color }}>
        {formatDuration(seconds)}
      </T>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  clock: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: space.sm, minHeight: size.controlCompact, minWidth: 96, paddingHorizontal: space.md, borderRadius: radius.pill },
  pressed: { opacity: state.pressedOpacity },
});
