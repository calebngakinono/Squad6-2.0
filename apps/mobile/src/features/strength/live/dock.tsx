import { useRef } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Button } from "@/components/button";
import { ButtonRow } from "@/components/button-row";
import { T } from "@/components/screen-text";
import { adjustWorkoutRest, skipWorkoutRest } from "@/features/workout/store";
import { useNow } from "@/features/workout/use-workout";
import { haptic } from "@/lib/haptics";
import { useTheme } from "@/theme/theme";
import { minTouch, radius, space } from "@/theme/tokens";
import { secondsHeld, secondsToGo, type Hold } from "../hold";
import { formatRest, REST_STEP_S, restLeft, spokenRest, type Rest } from "../rest";

type Props = {
  /** The one thing to do now. */
  main: { label: string; hint?: string; onPress: () => void };
  /** Beside it, quieter: the other way to do it, or the way back. */
  other?: { label: string; onPress: () => void; removes?: boolean };
  /** A rest or a timed set that is running. */
  rest: Rest | null;
  hold: Hold | null;
  /** The picture is scrolled up, so its time stands here. */
  away: boolean;
};

/** The button says something else at once, and a second tap this soon was not meant for that. */
const TWICE = 800;

// The bottom of a live workout, where the thumb already is: the one thing to do now, and while someone rests, a longer or
// shorter rest above it.
export function WorkoutDock({ main, other, rest, hold, away }: Props) {
  const pressed = useRef(0);
  const button = (
    <Button
      label={main.label}
      accessibilityHint={main.hint}
      onPress={() => {
        if (Date.now() - pressed.current < TWICE) return;
        pressed.current = Date.now();
        main.onPress();
      }}
    />
  );
  return (
    <View style={styles.dock}>
      {rest ? (
        <View style={styles.rest}>
          {away ? <Left rest={rest} /> : null}
          <RestButton label={`−${REST_STEP_S} s`} spoken={`Rest ${REST_STEP_S} seconds less`} onPress={() => adjustWorkoutRest(-REST_STEP_S)} />
          <RestButton label={`+${REST_STEP_S} s`} spoken={`Rest ${REST_STEP_S} seconds more`} onPress={() => adjustWorkoutRest(REST_STEP_S)} />
          <RestButton label="Skip rest" spoken="Skip rest" onPress={skipWorkoutRest} />
        </View>
      ) : hold && away ? (
        <Held hold={hold} />
      ) : null}
      {other ? (
        <ButtonRow>
          <Button label={other.label} variant={other.removes ? "destructiveGhost" : "secondary"} onPress={other.onPress} />
          {button}
        </ButtonRow>
      ) : (
        button
      )}
    </View>
  );
}

function Left({ rest }: { rest: Rest }) {
  const left = restLeft(rest, useNow(true, rest.endsAt));
  return (
    <T variant="metric" numeric accessibilityRole="timer" accessibilityLabel={spokenRest(left)} style={styles.left}>
      {formatRest(left)}
    </T>
  );
}

function Held({ hold }: { hold: Hold }) {
  const now = useNow(true, hold.goAt);
  const toGo = secondsToGo(hold, now);
  return (
    <T variant="metric" numeric align="center" accessibilityRole="timer">
      {toGo > 0 ? `Starts in ${toGo}` : formatRest(secondsHeld(hold, now))}
    </T>
  );
}

function RestButton({ label, spoken, onPress }: { label: string; spoken: string; onPress: () => void }) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={spoken}
      onPress={() => {
        haptic.select();
        onPress();
      }}
      style={({ pressed }) => [styles.button, { backgroundColor: pressed ? t.color.surfacePressed : t.color.surface }]}
    >
      <T variant="label" numeric numberOfLines={1} maxFontSizeMultiplier={1.4}>
        {label}
      </T>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  dock: { gap: space.sm },
  rest: { flexDirection: "row", alignItems: "center", gap: space.sm },
  left: { minWidth: 64 },
  // As wide as its words need, and an equal share of what is left.
  button: { flexGrow: 1, flexShrink: 1, minHeight: minTouch, paddingHorizontal: space.xs, borderRadius: radius.bar, borderCurve: "continuous", alignItems: "center", justifyContent: "center" },
});
