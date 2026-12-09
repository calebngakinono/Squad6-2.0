import { useEffect, useRef } from "react";
import { Alert, Pressable, StyleSheet, View } from "react-native";
import { Button } from "@/components/button";
import { Progress } from "@/components/progress";
import { T } from "@/components/screen-text";
import { haptic } from "@/lib/haptics";
import { adjustWorkoutRest, completeSet, endRestIfOver, currentPlan, skipWorkoutRest, transitionWorkout, type LocalWorkout } from "@/features/workout/store";
import { useNow } from "@/features/workout/use-workout";
import { useTheme } from "@/theme/theme";
import { minTouch, radius, space, state } from "@/theme/tokens";
import { openPicker } from "./actions";
import { formatRest, REST_STEP_S, restLeft, restShare } from "./rest";
import { nextSet } from "./strength-session";
import { formatSeconds, formatWeight, type WeightUnit } from "./units";

type Props = { workout: LocalWorkout; running: boolean; unit: WeightUnit; onFinish: () => void };

// The bottom of the live gym workout, where the thumb already is: the rest countdown after a set
// (−15, +15, Skip), then the next set with its numbers and one big Log set. Logging a set here is the
// same as ticking it on its card: it logs it now, with the numbers shown, and starts the rest. Paused,
// it offers Resume; with every planned set done, Finish.
export function GymDock({ workout, running, unit, onFinish }: Props) {
  const rest = workout.rest ?? null;
  const now = useNow(running && rest !== null);
  const plan = currentPlan(workout);
  const next = nextSet(plan);
  const left = rest ? restLeft(rest, now) : 0;
  const resting = rest !== null && left > 0;

  // The moment rest is up, while the app is open: a buzz (the lock screen gets a notification instead),
  // but not when coming back to the app long after it ended. Then the rest is cleared, so the clock
  // stops ticking.
  const wasResting = useRef(resting);
  useEffect(() => {
    if (wasResting.current && !resting && rest !== null && now - rest.endsAt < 2000) haptic.success();
    wasResting.current = resting;
    if (rest !== null && !resting) endRestIfOver(rest.startedAt);
  }, [resting, rest, now]);

  if (!running) {
    return <Button label="Resume" onPress={() => transitionWorkout("resume")} />;
  }

  if (!next) {
    return plan.items.length === 0 ? (
      <Button label="Add exercise" onPress={() => openPicker("live")} />
    ) : (
      <View style={styles.wrap}>
        <T variant="small" tone="textMuted" align="center">
          Every planned set is done.
        </T>
        <Button label="Finish workout" onPress={onFinish} />
      </View>
    );
  }

  const { item, index } = next;
  const s = item.sets[index];
  const amount = item.measure === "time" ? (s.seconds != null ? formatSeconds(s.seconds) : null) : s.reps != null ? `${s.reps} reps` : null;
  const weight = item.loaded && s.weightKg != null ? formatWeight(s.weightKg, unit) : item.loaded ? null : "Bodyweight";
  const values = [weight, amount].filter(Boolean).join(" × ");

  function log() {
    const problem = completeSet(item.id, s.id);
    if (problem) {
      haptic.error();
      Alert.alert("Check that set", `${problem} Change it on the ${item.name} card.`);
    } else haptic.tap();
  }

  return (
    <View style={styles.wrap}>
      {resting && rest ? (
        <View style={styles.rest} accessibilityLiveRegion="polite">
          <View style={styles.restTop}>
            <T variant="heading" tone="textMuted">
              Rest
            </T>
            <T variant="metric" numeric accessibilityLabel={`Rest, ${Math.floor(left / 60)} minutes ${left % 60} seconds left`} style={styles.restTime}>
              {formatRest(left)}
            </T>
            <RestButton label="−15" spoken="Rest 15 seconds less" onPress={() => adjustWorkoutRest(-REST_STEP_S)} />
            <RestButton label="+15" spoken="Rest 15 seconds more" onPress={() => adjustWorkoutRest(REST_STEP_S)} />
            <RestButton label="Skip" spoken="Skip the rest" onPress={skipWorkoutRest} />
          </View>
          <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <Progress value={Math.round(restShare(rest, now) * 100)} total={100} label="Rest" />
          </View>
        </View>
      ) : null}

      <View style={styles.next} accessible accessibilityLabel={`Next: ${item.name}, set ${index + 1} of ${item.sets.length}${values ? `, ${values}` : ""}`}>
        <View style={styles.nextText}>
          <T variant="label" numberOfLines={1}>
            {item.name}
          </T>
          <T variant="small" tone="textMuted" numeric>
            {`Set ${index + 1} of ${item.sets.length}`}
          </T>
        </View>
        {values ? (
          <T variant="metric" numeric>
            {values}
          </T>
        ) : (
          <T variant="small" tone="warning">
            Enter the numbers
          </T>
        )}
      </View>
      <Button label={resting ? "Log set now" : "Log set"} accessibilityHint="Logs this set with these numbers and starts your rest" onPress={log} />
    </View>
  );
}

function RestButton({ label, spoken, onPress }: { label: string; spoken: string; onPress: () => void }) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={spoken}
      hitSlop={4}
      onPress={() => {
        haptic.select();
        onPress();
      }}
      style={({ pressed }) => [styles.restButton, { borderColor: t.color.borderStrong }, pressed && { opacity: state.pressedOpacity }]}
    >
      <T variant="action" tone="text">
        {label}
      </T>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.sm },
  rest: { gap: space.xs },
  restTop: { flexDirection: "row", alignItems: "center", gap: space.sm },
  restTime: { flex: 1 },
  // Outlined like the secondary action bar, in the same condensed caps, just smaller.
  restButton: { minHeight: minTouch, minWidth: minTouch + 4, paddingHorizontal: space.sm, borderRadius: radius.field, borderWidth: 2, alignItems: "center", justifyContent: "center" },
  next: { flexDirection: "row", alignItems: "center", gap: space.md, paddingHorizontal: space.xs },
  nextText: { flex: 1, gap: space.xxs },
});
