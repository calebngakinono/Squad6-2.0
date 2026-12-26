import { router, Stack } from "expo-router";
import { useEffect, useState } from "react";
import { EmptyState } from "@/components/empty-state";
import { plainHeader } from "@/components/picture-header";
import { Screen } from "@/components/screen";
import { LiveWorkout } from "@/features/strength/live/live-workout";
import { FinishedWorkout } from "@/features/workout/finish/finished-workout";
import { activityInfo, stateOf } from "@/features/workout/machine";
import { TimerWorkout } from "@/features/workout/timer-workout";
import { useWorkout } from "@/features/workout/use-workout";
import { useTheme } from "@/theme/theme";

// The workout on this phone: while it is being done, and once it is finished until Done.
export default function WorkoutScreen() {
  const t = useTheme();
  const live = useWorkout();
  // Done and Discard let go of the workout while the screen is still sliding away. It leaves the way it was.
  const [leaving, setLeaving] = useState<{ showing: typeof live; first: () => void } | null>(null);
  useEffect(() => {
    if (!leaving) return;
    leaving.first();
    router.dismissTo("/");
  }, [leaving]);
  const onLeave = (first: () => void) => setLeaving({ showing: live, first });

  const showing = leaving?.showing ?? live;
  const { workout } = showing;
  const state = workout ? stateOf(workout.events) : null;
  if (workout && state === "finished") return <FinishedWorkout key={workout.clientSessionId} {...{ workout, showing, onLeave }} />;
  if (workout && (state === "active" || state === "paused")) {
    return activityInfo(workout.activity).sets ? <LiveWorkout {...{ workout, onLeave }} /> : <TimerWorkout {...{ workout, onLeave }} />;
  }
  return (
    <Screen header>
      <Stack.Screen options={{ ...plainHeader(t), title: "Workout", headerTitle: undefined, headerRight: undefined }} />
      <EmptyState title="No workout in progress" message="Start one from Home." action={{ label: "Back", onPress: () => router.back() }} />
    </Screen>
  );
}
