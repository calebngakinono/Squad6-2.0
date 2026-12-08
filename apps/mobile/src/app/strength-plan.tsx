import { router, Stack } from "expo-router";
import { Alert, Platform, StyleSheet, View } from "react-native";
import { Button } from "@/components/button";
import { EmptyState } from "@/components/empty-state";
import { Screen } from "@/components/screen";
import { T } from "@/components/screen-text";
import { useSession } from "@/lib/session";
import { itemMenu, openPicker, openReorder, startStrength } from "@/features/strength/actions";
import { ButtonRow } from "@/components/button-row";
import { setDraft, updateDraft, useDraft } from "@/features/strength/draft";
import { ExerciseCard } from "@/features/strength/exercise-card";
import { addSet, asRoutine, estimateMinutes, removeSet, setCount, updateSet } from "@/features/strength/plan";
import { deleteRoutine, newId, saveRoutine, useStrength } from "@/features/strength/store";
import { space } from "@/theme/tokens";

// Strength step 2: the workout before it starts. Every part is a suggestion: change numbers, swap, add,
// remove or reorder, then Start. The timer starts on Start, not while browsing.
export default function StrengthPlanScreen() {
  const { session } = useSession();
  const { unit } = useStrength(session!.user.id);
  const draft = useDraft();

  if (!draft) {
    return (
      <Screen header>
        <Stack.Screen options={{ headerShown: true, title: "Workout" }} />
        <EmptyState title="No workout planned" message="Choose what to train first." action={{ label: "Back", onPress: () => router.back() }} />
      </Screen>
    );
  }

  const { plan, routineId, planDay } = draft;
  const count = plan.items.length;

  function start() {
    if (startStrength(plan, planDay)) setDraft(null);
  }

  function save() {
    const store = (name: string) => {
      const r = saveRoutine(name, asRoutine(plan, newId));
      setDraft({ plan: { ...plan, title: r.name }, routineId: r.id, planDay });
    };
    if (Platform.OS === "ios") {
      Alert.prompt("Save as routine", "Find it next time under Gym.", (name) => name?.trim() && store(name), "plain-text", plan.title);
    } else {
      store(plan.title);
      Alert.alert("Routine saved", `"${plan.title}" is saved under Gym.`);
    }
  }

  return (
    <Screen header footer={<Button label="Start workout" accessibilityHint="Starts the timer" onPress={start} />}>
      <Stack.Screen options={{ headerShown: true, title: "" }} />
      <View style={styles.intro}>
        <T variant="title" accessibilityRole="header">
          {plan.title}
        </T>
        <T tone="textMuted">
          {count === 0
            ? "Add the exercises you want to do, or start and add them as you go."
            : `${count} ${count === 1 ? "exercise" : "exercises"} · ${setCount(plan)} sets · about ${estimateMinutes(plan)} min. A starting point: change anything.`}
        </T>
      </View>

      {plan.items.map((item) => (
        <ExerciseCard
          key={item.id}
          item={item}
          unit={unit}
          mode="plan"
          onEditSet={(setId, patch) => {
            updateDraft((p) => updateSet(p, item.id, setId, patch));
            return null;
          }}
          onAddSet={() => updateDraft((p) => addSet(p, item.id, newId))}
          onRemoveSet={(setId) => updateDraft((p) => removeSet(p, item.id, setId))}
          onMenu={() => void itemMenu("draft", plan, item)}
        />
      ))}

      <ButtonRow>
        <Button label="Add exercise" variant="secondary" onPress={() => openPicker("draft")} />
        {count > 1 ? <Button label="Reorder" variant="secondary" onPress={() => openReorder("draft")} /> : null}
      </ButtonRow>
      {count > 0 && <Button label={routineId ? "Update saved routine" : "Save as routine"} variant="ghost" onPress={save} />}
      {routineId && (
        <Button
          label="Delete this routine"
          variant="destructiveGhost"
          onPress={() =>
            Alert.alert("Delete this routine?", "Your past workouts stay in your history.", [
              { text: "Keep", style: "cancel" },
              {
                text: "Delete",
                style: "destructive",
                onPress: () => {
                  deleteRoutine(routineId);
                  setDraft({ ...draft, routineId: null });
                },
              },
            ])
          }
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  intro: { gap: space.xs },
});
