import { StyleSheet, useWindowDimensions, View } from "react-native";
import { T } from "@/components/screen-text";
import { layout, space } from "@/theme/tokens";

export type Fact = {
  value: string;
  label: string;
  /** What it earned stands in the accent, a new best in gold. */
  tone?: "accent" | "achievement";
  /** Read aloud in place of the two, where a voice would get the figure wrong ("2:28"). */
  spoken?: string;
};

type Props = {
  facts: readonly Fact[];
  /** Side by side, one under the other with the words lined up, or like a scoreboard: each word under its figure. */
  arrange?: "beside" | "stacked" | "scoreboard";
  /** The figures of something to look back on. */
  large?: boolean;
  /** Read aloud as one, in place of each on its own. */
  label?: string;
};

/** About the width of a digit of `metric`, with a little air. */
const DIGIT = 14;

// A few numbers and what each of them counts, for the head of a screen.
export function Facts({ facts, arrange = "beside", large = false, label }: Props) {
  const { fontScale } = useWindowDimensions();
  // Large words don't fit under each other's figures.
  const board = arrange === "scoreboard" && fontScale <= layout.largeText;
  const lined = arrange !== "beside" && !board;
  const digits = Math.max(...facts.map((f) => f.value.length));
  return (
    <View style={board ? styles.board : !lined && styles.beside} accessible={!!label} accessibilityLabel={label}>
      {facts.map((f) => (
        <View key={f.label} style={board ? styles.column : styles.fact} accessible={!label} accessibilityLabel={label ? undefined : f.spoken}>
          <T
            variant="metric"
            tone={f.tone ?? "text"}
            numeric
            numberOfLines={board ? 1 : undefined}
            adjustsFontSizeToFit={board}
            style={[lined && { minWidth: DIGIT * digits * Math.min(fontScale, 1.5) }, board && large && styles.large]}
          >
            {f.value}
          </T>
          <T variant="small" tone="textSecondary">
            {f.label}
          </T>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  beside: { flexDirection: "row", flexWrap: "wrap", columnGap: space.lg },
  fact: { flexDirection: "row", alignItems: "baseline", gap: space.sm },
  board: { flexDirection: "row", gap: space.sm },
  column: { flex: 1 },
  large: { fontSize: 38, lineHeight: 42 },
});
