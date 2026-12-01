import { Alert, Platform, StyleSheet, View } from "react-native";
import { Button } from "@/components/button";
import { Card } from "@/components/card";
import { T } from "@/components/screen-text";
import { useSession } from "@/lib/session";
import { completeSet, currentPlan, editSet, undoSet, updatePlan, type LocalWorkout } from "@/features/workout/store";
import { formatDuration } from "@/features/workout/machine";
import { useNow } from "@/features/workout/use-workout";
import { space } from "@/theme/tokens";
import { itemMenu, openPicker } from "./actions";
import { ExerciseCard } from "./exercise-card";
import { addSet, asRoutine, isDone, removeSet, type Plan } from "./plan";
import { newId, saveRoutine, useStrength } from "./store";
import { formatSeconds } from "./units";

/** The next set to do: the first planned set, in plan order. */
export function nextSet(plan: Plan) {
  for (const item of plan.items) {
    const k = item.sets.findIndex((s) => !isDone(s));
    if (k >= 0) return { item, index: k };
  }
  return null;
}

/** Only what was done, for the summary after the finish. */
export const donePart = (plan: Plan): Plan => ({
  ...plan,
  items: plan.items.map((i) => ({ ...i, sets: i.sets.filter(isDone) })).filter((i) => i.sets.length > 0),
});

// The strength part of the live workout: rest since the last set, what's next, and the plan as a log
// to tick off. Ticking a set is what logs it (with the time of the tap). After the finish, only what was
// done is shown, with an offer to save it as a routine.
export function StrengthSession({ workout, open, running }: { workout: LocalWorkout; open: boolean; running: boolean }) {
  const { session } = useSession();
  const { unit } = useStrength(session!.user.id);
  const now = useNow(open && running);
  const plan = currentPlan(workout);
  const shown = open ? plan : donePart(plan);

  const logged = workout.sets.filter((s) => !s.deleted);
  const lastAt = logged.length > 0 ? Math.max(...logged.map((s) => s.at)) : null;
  const lastItem = plan.items.find((i) => i.sets.some((s) => s.doneId && logged.find((l) => l.id === s.doneId && l.at === lastAt)));
  const next = nextSet(plan);
  const rest = lastAt !== null ? Math.max(0, Math.floor((now - lastAt) / 1000)) : null;
  const restTarget = lastItem?.restS ?? null;

  function saveAsRoutine() {
    const done = donePart(plan);
    const store = (name: string) => {
      saveRoutine(name, asRoutine(done, newId));
      Alert.alert("Routine saved", "Find it next time under Strength, Your workouts.");
    };
    if (Platform.OS === "ios") Alert.prompt("Save as routine", undefined, (name) => name?.trim() && store(name), "plain-text", done.title);
    else store(done.title);
  }

  return (
    <View style={styles.wrap}>
      {open && (rest !== null || next) && (
        <Card variant="sunken">
          {rest !== null && running ? (
            <View style={styles.restRow} accessible accessibilityLabel={`Rest ${Math.floor(rest / 60)} minutes ${rest % 60} seconds`}>
              <T variant="label" tone="textMuted">
                Rest
              </T>
              <T variant="metric" numeric tone={restTarget !== null && rest >= restTarget ? "accent" : "text"}>
                {formatDuration(rest)}
              </T>
              {restTarget !== null && (
                <T variant="small" tone="textMuted">
                  {rest >= restTarget ? "Ready for the next set" : `of ${formatSeconds(restTarget)}`}
                </T>
              )}
            </View>
          ) : null}
          {next ? (
            <T tone="textMuted">{`Next: ${next.item.name}, set ${next.index + 1} of ${next.item.sets.length}`}</T>
          ) : plan.items.length > 0 ? (
            <T tone="textMuted">Every planned set is done. Add more or finish.</T>
          ) : null}
        </Card>
      )}

      {shown.items.map((item) => (
        <ExerciseCard
          key={item.id}
          item={item}
          unit={unit}
          mode={open ? "live" : "review"}
          onEditSet={(setId, patch) => editSet(item.id, setId, patch)}
          onComplete={(setId) => completeSet(item.id, setId)}
          onUndo={(setId) => undoSet(item.id, setId)}
          onAddSet={() => updatePlan((p) => addSet(p, item.id, newId))}
          onRemoveSet={(setId) => updatePlan((p) => removeSet(p, item.id, setId))}
          onMenu={() => void itemMenu("live", plan, item)}
        />
      ))}

      {open && plan.items.length === 0 && (
        <T tone="textMuted">Add your first exercise. Tick each set as you finish it: that logs it.</T>
      )}
      {open && <Button label="Add exercise" variant="secondary" onPress={() => openPicker("live")} />}

      <T variant="caption" tone="textMuted">
        {open
          ? "A set is logged when you tick it, at that moment. Six or more sets spread through the workout earn points; planned numbers and weight never do."
          : "Entered by you (manual). Weight is never used for points."}
      </T>

      {!open && shown.items.length > 0 && <Button label="Save as routine" variant="ghost" onPress={saveAsRoutine} />}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.md },
  restRow: { flexDirection: "row", alignItems: "baseline", gap: space.sm, flexWrap: "wrap" },
});
