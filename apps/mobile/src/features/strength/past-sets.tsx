import { StyleSheet, View } from "react-native";
import { Button } from "@/components/button";
import { Card } from "@/components/card";
import { T } from "@/components/screen-text";
import { useSession } from "@/lib/session";
import { previewPlan } from "./actions";
import { repeatPlan, summarize, type LoggedRow } from "./history";
import { goalOf } from "./setup";
import { newId, useStrength } from "./store";
import { topSet } from "./records";
import { formatSeconds, formatWeight, type WeightUnit } from "./units";
import { space } from "@/theme/tokens";

const setText = (s: { reps: number | null; seconds: number | null; weightKg: number | null }, unit: WeightUnit) =>
  s.seconds != null ? formatSeconds(s.seconds) : s.weightKg ? `${formatWeight(s.weightKg, unit)} × ${s.reps ?? 0}` : `${s.reps ?? 0}`;

// What was lifted in a past gym workout: each exercise with its sets in order and its top set, then
// "Do this workout again", which opens it as a plan with the same numbers (nothing done). The sets are
// the person's own entries, and the caption says so.
export function PastSets({ rows }: { rows: readonly LoggedRow[] }) {
  const { session } = useSession();
  const strength = useStrength(session!.user.id);
  const { unit } = strength;
  const workout = summarize(rows).workouts[0];
  if (!workout) return null;

  return (
    <View style={styles.wrap}>
      <Card>
        {workout.exercises.map((e, k) => {
          const top = topSet(e.sets);
          return (
            <View key={`${e.name}-${k}`} style={styles.exercise} accessible accessibilityLabel={`${e.name}: ${e.sets.map((s) => setText(s, unit)).join(", ")}`}>
              <View style={styles.row}>
                <T variant="label" style={styles.name}>
                  {e.name}
                </T>
                {top ? (
                  <T variant="label" numeric>
                    {setText(top, unit)}
                  </T>
                ) : null}
              </View>
              <T variant="small" tone="textMuted" numeric>
                {`${e.sets.length} ${e.sets.length === 1 ? "set" : "sets"} · ${e.sets.map((s) => setText(s, unit)).join(", ")}`}
              </T>
            </View>
          );
        })}
        <T variant="caption" tone="textMuted">
          Entered by you (manual). Weight is never used for points.
        </T>
      </Card>
      <Button
        label="Do this workout again"
        variant="secondary"
        accessibilityHint="Opens it as a plan with the same numbers, to change before starting"
        onPress={() =>
          previewPlan({ plan: { ...repeatPlan(workout, { level: strength.level, unit, history: strength.history, newId, goal: goalOf(strength.prefs.setup) }), title: "Same again" }, routineId: null })
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.sm },
  exercise: { gap: space.xxs },
  row: { flexDirection: "row", alignItems: "baseline", gap: space.sm },
  name: { flex: 1 },
});
