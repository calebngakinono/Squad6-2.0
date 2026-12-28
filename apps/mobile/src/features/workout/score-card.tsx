import type { WorkoutScore } from "@squad-six/shared";
import { StyleSheet, View } from "react-native";
import { T } from "@/components/screen-text";
import { useTheme } from "@/theme/theme";
import { space } from "@/theme/tokens";
import { summarizeScore } from "./score-summary";

type Props = {
  score: WorkoutScore;
  /** A closing line about where the number came from or whether it can still change. */
  footnote?: string;
};

// How the server scored a workout that counted: the lines that add up to the total and plain-language notes. Display
// only: every number is the server's (summarizeScore formats, never calculates).
export function ScoreCard({ score, footnote }: Props) {
  const t = useTheme();
  const summary = summarizeScore(score);
  return (
    <View style={styles.wrap}>
      {/* The total stands at the top of the screen, so this only explains it. */}
      <T variant="heading" accessibilityRole="header" accessibilityLabel={`How your ${summary.headline} add up`}>
        How your points add up
      </T>
      <View>
        {summary.lines.map((line, i) => (
          <View
            key={line.label}
            style={[styles.line, i < summary.lines.length - 1 && { borderBottomColor: t.color.border, borderBottomWidth: StyleSheet.hairlineWidth }]}
            accessible
            accessibilityLabel={`${line.label}: ${line.value}`}
          >
            <T variant="label" style={styles.grow}>
              {line.label}
            </T>
            <T variant="metric" numeric>
              {line.value}
            </T>
          </View>
        ))}
      </View>
      {summary.notes.map((note) => (
        <T key={note} variant="small" tone="textMuted">
          {note}
        </T>
      ))}
      {footnote ? (
        <T variant="caption" tone="textMuted">
          {footnote}
        </T>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.sm },
  line: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", gap: space.md, minHeight: 48, paddingVertical: space.sm },
  grow: { flexShrink: 1 },
});
