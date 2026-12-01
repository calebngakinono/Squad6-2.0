import { router, Stack } from "expo-router";
import { Button } from "@/components/button";
import { Card } from "@/components/card";
import { Grid } from "@/components/grid";
import { Screen } from "@/components/screen";
import { T } from "@/components/screen-text";
import { Tile } from "@/components/tile";
import { canPlan } from "@/features/guide/templates";
import { pointsHint } from "@/features/workout/evidence-tips";
import { ACTIVITIES } from "@/features/workout/machine";
import { connectAppleHealth, startWorkout } from "@/features/workout/store";
import { useWorkout } from "@/features/workout/use-workout";

// Pick an activity, then (except Other) a session to follow. Each tile says what lets it earn points, so nobody
// finds out after a workout that the timer alone earns none.
export default function StartWorkoutScreen() {
  const { health } = useWorkout();
  return (
    <Screen header>
      <Stack.Screen options={{ headerShown: true, title: "Start a workout" }} />
      <T tone="textMuted">Pick an activity, then a session to follow (or just start). The timer starts when you do.</T>
      <Grid>
        {ACTIVITIES.map((a) => {
          const hint = pointsHint(a.value, health.connected);
          return (
            <Tile
              key={a.value}
              title={a.label}
              caption={hint}
              accessibilityLabel={`Start ${a.label}. ${hint}`}
              accessibilityHint={a.value === "other" ? "Starts the timer now" : "Choose your session first"}
              onPress={() => {
                // Every activity but Other plans first (or "Just start"); the timer starts on Start there.
                if (a.value === "strength") router.push("/strength");
                else if (canPlan(a.value)) router.push({ pathname: "/plan-workout", params: { activity: a.value } });
                else if (startWorkout(a.value)) router.replace("/workout");
              }}
            />
          );
        })}
      </Grid>
      {/* After the tiles, so starting stays one tap: the offer for anyone who trains with a watch. */}
      {health.available && !health.connected && (
        <Card>
          <T variant="headline">Train with a watch?</T>
          <T tone="textMuted">
            Connect Apple Health and a workout your watch or another app records is matched to yours as proof, so
            swims, yoga and gym sessions can earn points. Squad Six reads workouts and heart rate only.
          </T>
          <Button label="Connect Apple Health" variant="secondary" onPress={() => void connectAppleHealth()} />
        </Card>
      )}
    </Screen>
  );
}
