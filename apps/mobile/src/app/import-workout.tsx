import { router, Stack, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { EmptyState } from "@/components/empty-state";
import { plainHeader } from "@/components/picture-header";
import { Screen } from "@/components/screen";
import { AddWorkout } from "@/features/workout/import/add-workout";
import { findPending } from "@/features/workout/import/store";
import { useSession } from "@/lib/session";
import { useTheme } from "@/theme/theme";

// A workout from Apple Health that waits to be added.
export default function ImportWorkoutScreen() {
  const t = useTheme();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { session } = useSession();
  const userId = session!.user.id;
  // It leaves the list as soon as it is added, and stays on this screen.
  const [found] = useState(() => (id ? findPending(userId, id) : undefined));
  if (found) return <AddWorkout userId={userId} found={found} />;
  return (
    <Screen header>
      <Stack.Screen options={{ ...plainHeader(t), title: "Workout" }} />
      <EmptyState
        scene="no_workouts"
        title="Nothing to add"
        message="This workout was already added, dismissed, or removed from Apple Health."
        action={{ label: "Done", onPress: () => router.back() }}
      />
    </Screen>
  );
}
