import { router, Stack } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button } from "@/components/button";
import { Enter } from "@/components/enter";
import { Icon, type SFSymbol } from "@/components/icon";
import { ListGroup } from "@/components/list-group";
import { ListRow } from "@/components/list-row";
import { PressScale } from "@/components/press-scale";
import { Screen } from "@/components/screen";
import { T } from "@/components/screen-text";
import { canPlan } from "@/features/guide/templates";
import { setStrengthStyle, type StrengthStyle } from "@/features/strength/store";
import { pointsHint } from "@/features/workout/evidence-tips";
import { ACTIVITIES, type Activity } from "@/features/workout/machine";
import { ACTIVITY_SYMBOL } from "@/features/workout/activity-symbol";
import { connectAppleHealth, startWorkout } from "@/features/workout/store";
import { useWorkout } from "@/features/workout/use-workout";
import { useTheme } from "@/theme/theme";
import { radius, space } from "@/theme/tokens";

// The workout picker (2026-12-18, replacing the ten-tile grid): Strength training and Calisthenics first,
// every other activity one tap further under "Log another activity". Calisthenics is a strength workout
// with bodyweight exercises (same points rules), shown by its own name.
const PRIMARY: readonly { style: StrengthStyle; label: string; symbol: SFSymbol; hint: string }[] = [
  { style: "strength", label: "Strength training", symbol: ACTIVITY_SYMBOL.strength, hint: "Weights and machines. Log 6 sets to earn points" },
  { style: "calisthenics", label: "Calisthenics", symbol: "figure.strengthtraining.functional", hint: "Bodyweight only. Log 6 sets to earn points" },
];

const OTHERS = ACTIVITIES.filter((a) => a.value !== "strength");

export default function StartWorkoutScreen() {
  const { health } = useWorkout();
  const t = useTheme();
  const [more, setMore] = useState(false);
  return (
    <Screen header>
      <Stack.Screen options={{ headerShown: true, title: "Start a workout" }} />
      <View style={styles.primary}>
        {PRIMARY.map((p, i) => (
          <Enter key={p.style} index={i}>
            <PressScale
              accessibilityRole="button"
              accessibilityLabel={`${p.label}. ${p.hint}`}
              accessibilityHint="Choose your session first"
              onPress={() => {
                setStrengthStyle(p.style);
                router.push("/strength");
              }}
              style={[styles.tile, { backgroundColor: t.color.surface }]}
            >
              <View style={[styles.disc, { backgroundColor: t.color.accent }]}>
                <Icon name={p.symbol} size={26} color={t.color.onAccent} />
              </View>
              <View style={styles.tileText}>
                <T variant="headline">{p.label}</T>
                <T variant="caption" tone="textMuted">
                  {p.hint}
                </T>
              </View>
            </PressScale>
          </Enter>
        ))}
      </View>

      {more ? (
        <ListGroup>
          {OTHERS.map((a) => (
            <ListRow
              key={a.value}
              title={a.label}
              subtitle={pointsHint(a.value, health.connected)}
              leading={<Icon name={ACTIVITY_SYMBOL[a.value]} size={22} color={t.color.text} />}
              accessibilityHint={a.value === "other" ? "Starts the timer now" : "Choose your session first"}
              onPress={() => begin(a.value)}
            />
          ))}
        </ListGroup>
      ) : (
        <Button variant="secondary" label="Log another activity" accessibilityHint="Runs, walks, rides, swims, yoga and more" onPress={() => setMore(true)} />
      )}

      {/* After the choices, so starting stays one tap: the offer for anyone who trains with a watch. */}
      {health.available && !health.connected && (
        <View style={[styles.watch, { backgroundColor: t.color.accentSoft }]}>
          <T variant="headline">Train with a watch?</T>
          <T variant="small">
            Connect Apple Health and a workout your watch or another app records is matched to yours as proof, so
            swims, yoga and gym sessions can earn points. Squad Six reads workouts and heart rate only.
          </T>
          <Button label="Connect Apple Health" onPress={() => void connectAppleHealth()} />
        </View>
      )}
    </Screen>
  );
}

function begin(activity: Activity) {
  // Every activity but Other plans first (or "Just start"); the timer starts on Start there.
  if (canPlan(activity)) router.push({ pathname: "/plan-workout", params: { activity } });
  else if (startWorkout(activity)) router.replace("/workout");
}

const styles = StyleSheet.create({
  primary: { gap: space.sm },
  tile: {
    minHeight: 112,
    borderRadius: radius.card,
    borderCurve: "continuous",
    padding: space.md,
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
  },
  tileText: { flex: 1, gap: space.xs },
  disc: { width: 52, height: 52, borderRadius: 26, alignItems: "center", justifyContent: "center" },
  watch: { borderRadius: radius.card, borderCurve: "continuous", padding: space.md, gap: space.sm },
});
