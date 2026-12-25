import { StyleSheet, useWindowDimensions, View } from "react-native";
import { T } from "@/components/screen-text";
import { space } from "@/theme/tokens";

export type Fact = {
  value: string;
  label: string;
  accent?: boolean;
  /** Read aloud in place of the two, where a voice would get the figure wrong ("2:28"). */
  spoken?: string;
};

type Props = {
  facts: readonly Fact[];
  /** One under the other, with the words lined up. Otherwise side by side. */
  stacked?: boolean;
  /** Read aloud as one, in place of each on its own. */
  label?: string;
};

/** About the width of a digit of `metric`, with a little air. */
const DIGIT = 14;

// A few numbers and what each of them counts, for the head of a screen.
export function Facts({ facts, stacked = false, label }: Props) {
  const { fontScale } = useWindowDimensions();
  const digits = Math.max(...facts.map((f) => f.value.length));
  return (
    <View style={!stacked && styles.beside} accessible={!!label} accessibilityLabel={label}>
      {facts.map((f) => (
        <View key={f.label} style={styles.fact} accessible={!label} accessibilityLabel={label ? undefined : f.spoken}>
          <T variant="metric" tone={f.accent ? "accent" : "text"} numeric style={stacked && { minWidth: DIGIT * digits * Math.min(fontScale, 1.5) }}>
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
});
