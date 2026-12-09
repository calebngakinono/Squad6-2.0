import { router, Stack } from "expo-router";
import { View } from "react-native";
import { Button } from "@/components/button";
import { Enter } from "@/components/enter";
import { Screen } from "@/components/screen";
import { T } from "@/components/screen-text";
import { canPlan } from "@/features/guide/templates";
import { ActivityLane } from "@/features/workout/activity-lane";
import { pointsHint } from "@/features/workout/evidence-tips";
import { Block, LaneGroup } from "@/features/workout/lanes";
import { ACTIVITIES } from "@/features/workout/machine";
import { ACTIVITY_SYMBOL } from "@/features/workout/activity-symbol";
import { connectAppleHealth, startWorkout } from "@/features/workout/store";
import { useWorkout } from "@/features/workout/use-workout";
import { layout, space } from "@/theme/tokens";

// Pick an activity, then (except Other) a session to follow. Each lane says what lets it earn points, so nobody
// finds out after a workout that the timer alone earns none. The activities are laid out as lanes on the
// start line: tall, full-width and numbered, so choosing one is stepping onto the track.
export default function StartWorkoutScreen() {
  const { health } = useWorkout();
  return (
    <Screen header>
      <Stack.Screen options={{ headerShown: true, title: "Start a workout" }} />
      <T variant="title" accessibilityRole="header">
        Pick your lane.
      </T>
      <LaneGroup>
        {ACTIVITIES.map((a, i) => {
          const hint = pointsHint(a.value, health.connected);
          return (
            <Enter key={a.value} index={Math.min(i, 6)}>
              <ActivityLane
                lane={i + 1}
                last={i === ACTIVITIES.length - 1}
                title={a.label}
                caption={hint}
                symbol={ACTIVITY_SYMBOL[a.value]}
                accessibilityLabel={`Start ${a.label}. ${hint}`}
                accessibilityHint={a.value === "other" ? "Starts the timer now" : "Choose your session first"}
                onPress={() => {
                  // Every activity but Other plans first (or "Just start"); the timer starts on Start there.
                  if (a.value === "strength") router.push("/strength");
                  else if (canPlan(a.value)) router.push({ pathname: "/plan-workout", params: { activity: a.value } });
                  else if (startWorkout(a.value)) router.replace("/workout");
                }}
              />
            </Enter>
          );
        })}
      </LaneGroup>
      {/* After the lanes, so starting stays one tap: the offer for anyone who trains with a watch. */}
      {health.available && !health.connected && (
        <Block gap={space.md}>
          <T variant="heading">Train with a watch?</T>
          <T tone="textMuted">
            Connect Apple Health and a workout your watch or another app records is matched to yours as proof, so
            swims, yoga and gym sessions can earn points. Squad Six reads workouts and heart rate only.
          </T>
          <View style={{ marginBottom: layout.gutter / 2 }}>
            <Button label="Connect Apple Health" variant="secondary" onPress={() => void connectAppleHealth()} />
          </View>
        </Block>
      )}
    </Screen>
  );
}
