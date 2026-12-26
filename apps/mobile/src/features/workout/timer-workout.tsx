import { Stack } from "expo-router";
import { Alert, StyleSheet, View } from "react-native";
import { Button } from "@/components/button";
import { ButtonRow } from "@/components/button-row";
import { IconButton } from "@/components/icon-button";
import { Notice } from "@/components/notice";
import { plainHeader } from "@/components/picture-header";
import { Screen } from "@/components/screen";
import { T } from "@/components/screen-text";
import { useTheme } from "@/theme/theme";
import { space } from "@/theme/tokens";
import { activityInfo, formatDuration, stateOf } from "./machine";
import { liveSeconds, transitionWorkout, type LocalWorkout } from "./store";
import { useNow, useWorkout } from "./use-workout";

type Props = { workout: LocalWorkout; /** Leaves the screen after doing this. */ onLeave: (first: () => void) => void };

// A workout outside the gym. Those come from health records now, so an open one can only be from a phone that still has an
// older version of the app. It gets its time, Pause and Finish.
export function TimerWorkout({ workout, onLeave }: Props) {
  const t = useTheme();
  const { pending, offline, notice } = useWorkout();
  const running = stateOf(workout.events) === "active";
  const seconds = liveSeconds(workout, useNow(running, workout.events.at(-1)?.at));

  const discard = () =>
    Alert.alert("Discard this workout?", "It won't count. This can't be undone.", [
      { text: "Keep", style: "cancel" },
      { text: "Discard", style: "destructive", onPress: () => onLeave(() => transitionWorkout("cancel")) },
    ]);
  const finish = () =>
    Alert.alert("Finish this workout?", `Active time ${formatDuration(seconds)}.`, [
      { text: "Keep going", style: "cancel" },
      { text: "Finish", onPress: () => transitionWorkout("finish") },
    ]);

  return (
    <Screen
      header
      contentStyle={styles.stretch}
      footer={
        <ButtonRow>
          <Button label={running ? "Pause" : "Resume"} variant={running ? "secondary" : "primary"} onPress={() => transitionWorkout(running ? "pause" : "resume")} />
          <Button label="Finish" variant={running ? "primary" : "secondary"} onPress={finish} />
        </ButtonRow>
      }
    >
      <Stack.Screen
        options={{
          ...plainHeader(t),
          title: activityInfo(workout.activity).label,
          // Rare and destructive: up top, away from Pause and Finish, and it asks first.
          headerRight: () => <IconButton icon="trash" label="Discard workout" onPress={discard} />,
        }}
      />
      {notice ? <Notice message={notice} /> : null}
      <View style={styles.clock}>
        <T
          variant="timer"
          align="center"
          // One line however long it takes ("1:02:33"), smaller at the largest text sizes.
          numberOfLines={1}
          adjustsFontSizeToFit
          numeric
          style={styles.figure}
          tone={running ? "text" : "textMuted"}
          accessibilityRole="timer"
          accessibilityLabel={`Active time ${Math.floor(seconds / 60)} minutes ${seconds % 60} seconds`}
        >
          {formatDuration(seconds)}
        </T>
        <T variant="heading" tone={running ? "textMuted" : "warning"} align="center">
          {running ? "Active time" : "Paused"}
        </T>
        {pending > 0 && offline ? (
          <T variant="small" tone="warning" align="center" accessibilityLiveRegion="polite">
            {`${pending} ${pending === 1 ? "change is" : "changes are"} saved on this phone and will upload once you're online.`}
          </T>
        ) : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  stretch: { flexGrow: 1 },
  // In the middle of the screen, readable at arm's length.
  clock: { flexGrow: 1, minHeight: 360, justifyContent: "center", gap: space.sm },
  figure: { fontSize: 120, lineHeight: 120, letterSpacing: -1 },
});
