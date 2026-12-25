import { StyleSheet, View } from "react-native";
import { Button } from "@/components/button";
import { T } from "@/components/screen-text";
import { currentPlan, type LocalWorkout } from "@/features/workout/store";
import { useWorkout } from "@/features/workout/use-workout";
import { useSession } from "@/lib/session";
import { space } from "@/theme/tokens";
import { saveAsRoutine } from "./actions";
import { ExerciseCard } from "./exercise-card";
import { donePart } from "./plan";
import { bestsFrom, sessionRecords } from "./records";
import { useStrength } from "./store";
import { historyKey } from "./templates";

// What was done in a gym workout, after its finish, with the personal bests on the sets that beat them and an offer to save
// it as a routine.
export function StrengthSession({ workout }: { workout: LocalWorkout }) {
  const { session } = useSession();
  const strength = useStrength(session!.user.id);
  const { server } = useWorkout();
  const plan = donePart(currentPlan(workout));
  // Compared with workouts before this one (this one may already be in the history read from the server).
  const bests = bestsFrom(strength.workouts, server?.id ?? null);
  return (
    <View style={styles.wrap}>
      {plan.items.map((item) => (
        <ExerciseCard key={item.id} item={item} unit={strength.unit} records={sessionRecords(item, bests.get(historyKey(item.name)))} />
      ))}
      <T variant="caption" tone="textMuted">
        Entered by you (manual). Weight is never used for points.
      </T>
      {plan.items.length > 0 && <Button label="Save as routine" variant="ghost" onPress={() => saveAsRoutine(plan)} />}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.sm },
});
