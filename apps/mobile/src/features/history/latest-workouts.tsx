import type { MyWorkout } from "@squad-six/shared";
import { View } from "react-native";
import { useUnitSystem } from "@/features/settings/units";
import { useStrength } from "@/features/strength/store";
import { useScoringStart } from "@/features/workout/use-scoring-start";
import { useSession } from "@/lib/session";
import { WorkoutRow } from "./workout-row";

/** How many there is room for next to other things. All of them are in the training history. */
export const LATEST = 3;

// My last few workouts, on a screen that is about more than those: a profile, Home.
export function LatestWorkouts({ workouts }: { workouts: readonly MyWorkout[] }) {
  const { session } = useSession();
  const { workouts: lifted } = useStrength(session!.user.id);
  const miles = useUnitSystem() === "us";
  const scoringFrom = useScoringStart();
  const latest = workouts.slice(0, LATEST);
  return (
    <View>
      {latest.map((w, i) => (
        <WorkoutRow
          key={w.id}
          workout={w}
          lifted={lifted.find((l) => l.sessionId === w.id)}
          miles={miles}
          scoringFrom={scoringFrom}
          date={latest[i - 1]?.local_date === w.local_date ? null : "month"}
          divider={i < latest.length - 1}
        />
      ))}
    </View>
  );
}
