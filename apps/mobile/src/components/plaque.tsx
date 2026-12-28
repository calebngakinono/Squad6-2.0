import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { space, state } from "@/theme/tokens";
import { PressScale } from "./press-scale";
import { T } from "./screen-text";

type Props = {
  /** An athlete's round picture or a squad's shield, `PLAQUE_FACE` across. */
  face: ReactNode;
  /** Null while it is read. Its line is there from the start, so nothing moves when it comes in. */
  name: string | null;
  /** Whether that is me or my squad: in color, and in words for a screen reader where the name doesn't say it. */
  mine: boolean | "you" | "your squad";
  /** The badges next to a name, and what they are called. */
  marks?: { labels: string; shown: ReactNode } | null;
  /** What it was won with: "First of 212 athletes". */
  line: string | null;
  /** "14,210 points" */
  points: string | null;
  onPress: () => void;
};

export const PLAQUE_FACE = 72;

/** The plaque under a cup: who won it, what for, and with how many points. Opens the winner. */
export function Plaque({ face, name, mine, marks, line, points, onPress }: Props) {
  const [figure, unit] = points?.split(" ") ?? [];
  return (
    <PressScale
      accessibilityRole="button"
      accessibilityLabel={[[name, marks?.labels, mine === true ? null : mine].filter(Boolean).join(", "), line, points].filter(Boolean).join(". ")}
      onPress={onPress}
      style={({ pressed }) => [styles.plaque, pressed && { opacity: state.pressedOpacity }]}
    >
      {face}
      <View style={styles.words}>
        <View style={styles.name}>
          <T variant="sign" tone={mine ? "accent" : "text"} style={styles.shrink}>
            {name ?? " "}
          </T>
          {marks?.shown}
        </View>
        {line ? (
          <T variant="small" tone="textSecondary" lineBreakStrategyIOS="push-out">
            {line}
          </T>
        ) : null}
        {figure ? (
          <T variant="small" tone="textSecondary">
            <T variant="metric">{figure}</T> {unit}
          </T>
        ) : null}
      </View>
    </PressScale>
  );
}

const styles = StyleSheet.create({
  plaque: { flexDirection: "row", alignItems: "center", gap: space.md },
  words: { flex: 1, gap: space.xxs },
  name: { flexDirection: "row", alignItems: "center", gap: space.sm },
  shrink: { flexShrink: 1 },
});
