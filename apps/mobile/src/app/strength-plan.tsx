import { router, Stack } from "expo-router";
import { useState } from "react";
import { Alert } from "react-native";
import { Button } from "@/components/button";
import { EmptyState } from "@/components/empty-state";
import { Screen } from "@/components/screen";
import { T } from "@/components/screen-text";
import { TextLink } from "@/components/text-link";
import { useSession } from "@/lib/session";
import { saveAsRoutine, startStrength } from "@/features/strength/actions";
import { setDraft, useDraft } from "@/features/strength/draft";
import { SessionView } from "@/features/strength/session-view";
import { deleteRoutine, useStrength } from "@/features/strength/store";

// A workout that isn't the program's next session, before it starts: a routine, a past workout again or exercises they
// picked. Every part can be changed. The timer starts on Start, not while browsing.
export default function StrengthPlanScreen() {
  const { session } = useSession();
  const { unit } = useStrength(session!.user.id);
  const draft = useDraft();
  // Starting takes the draft; what was here stays while the workout comes in.
  const [shown, setShown] = useState(draft);
  if (draft && draft !== shown) setShown(draft);

  if (!shown) {
    return (
      <Screen header>
        <Stack.Screen options={{ headerShown: true, title: "Workout" }} />
        <EmptyState title="No workout planned" message="Choose what to train first." action={{ label: "Back", onPress: () => router.back() }} />
      </Screen>
    );
  }

  const { plan, routineId } = shown;

  const remove = () =>
    Alert.alert("Delete this routine?", "Your past workouts stay in your history.", [
      { text: "Keep", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => {
          deleteRoutine(routineId!);
          setDraft({ ...shown, routineId: null });
        },
      },
    ]);

  return (
    <Screen header footerWhileTyping={false} footer={<Button label="Start workout" icon="play.fill" accessibilityHint="Starts the timer" onPress={() => startStrength(plan)} />}>
      <Stack.Screen options={{ headerShown: true, title: "" }} />
      <SessionView
        plan={plan}
        unit={unit}
        links={
          plan.items.length > 0 ? (
            <>
              <TextLink label={routineId ? "Update routine" : "Save as routine"} onPress={() => saveAsRoutine(plan, (r) => setDraft({ ...shown, plan: { ...plan, title: r.name }, routineId: r.id }))} />
              {routineId ? <TextLink label="Delete routine" onPress={remove} /> : null}
            </>
          ) : null
        }
      >
        {plan.items.length === 0 ? <T tone="textSecondary">Add the exercises you want to do, or start and add them as you go.</T> : null}
      </SessionView>
    </Screen>
  );
}
