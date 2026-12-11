import { router, Stack } from "expo-router";
import { StyleSheet, View } from "react-native";
import { Button } from "@/components/button";
import { Enter } from "@/components/enter";
import { Icon } from "@/components/icon";
import { PressScale } from "@/components/press-scale";
import { Screen } from "@/components/screen";
import { T } from "@/components/screen-text";
import { canPlan } from "@/features/guide/templates";
import { pointsHint } from "@/features/workout/evidence-tips";
import { ACTIVITIES, type Activity } from "@/features/workout/machine";
import { ACTIVITY_SYMBOL } from "@/features/workout/activity-symbol";
import { connectAppleHealth, startWorkout } from "@/features/workout/store";
import { useWorkout } from "@/features/workout/use-workout";
import { useTheme } from "@/theme/theme";
import { radius, space } from "@/theme/tokens";

// Pick an activity, then (except Other) a session to follow. Two columns of tiles so every activity is in
// reach at once (2026-12-10, replacing ten full-width lanes). Each tile says what lets it earn points, so
// nobody finds out after a workout that the timer alone earns none.
export default function StartWorkoutScreen() {
  const { health } = useWorkout();
  const t = useTheme();
  return (
    <Screen header>
      <Stack.Screen options={{ headerShown: true, title: "Start a workout" }} />
      <View style={styles.grid}>
        {ACTIVITIES.map((a, i) => {
          const hint = pointsHint(a.value, health.connected);
          return (
            <Enter key={a.value} index={Math.min(i, 6)} style={styles.cell}>
              <PressScale
                accessibilityRole="button"
                accessibilityLabel={`Start ${a.label}. ${hint}`}
                accessibilityHint={a.value === "other" ? "Starts the timer now" : "Choose your session first"}
                onPress={() => begin(a.value)}
                style={[styles.tile, { backgroundColor: t.color.surface }]}
              >
                <View style={[styles.disc, { backgroundColor: t.color.accent }]}>
                  <Icon name={ACTIVITY_SYMBOL[a.value]} size={24} color={t.color.onAccent} />
                </View>
                <T variant="headline" numberOfLines={1}>
                  {a.label}
                </T>
                <T variant="caption" tone="textMuted" numberOfLines={3}>
                  {hint}
                </T>
              </PressScale>
            </Enter>
          );
        })}
      </View>
      {/* After the tiles, so starting stays one tap: the offer for anyone who trains with a watch. */}
      {health.available && !health.connected && (
        <View style={[styles.watch, { backgroundColor: t.color.accentSoft }]}>
          <T variant="headline">Train with a watch?</T>
          <T variant="small">
            Connect Apple Health and a workout your watch or another app records is matched to yours as proof, so
            swims, yoga and gym sessions can earn points. Squad Six reads workouts and heart rate only.
          </T>
          <Button label="Connect Apple Health" variant="secondary" onPress={() => void connectAppleHealth()} />
        </View>
      )}
    </Screen>
  );
}

function begin(activity: Activity) {
  // Every activity but Other plans first (or "Just start"); the timer starts on Start there.
  if (activity === "strength") router.push("/strength");
  else if (canPlan(activity)) router.push({ pathname: "/plan-workout", params: { activity } });
  else if (startWorkout(activity)) router.replace("/workout");
}

const styles = StyleSheet.create({
  grid: { flexDirection: "row", flexWrap: "wrap", gap: space.sm },
  // Two per row: half the width less half the gap.
  cell: { width: "48.8%", flexGrow: 1 },
  tile: { minHeight: 148, borderRadius: radius.card, borderCurve: "continuous", padding: space.md, gap: space.xs },
  disc: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center", marginBottom: space.xs },
  watch: { borderRadius: radius.card, borderCurve: "continuous", padding: space.md, gap: space.sm },
});
