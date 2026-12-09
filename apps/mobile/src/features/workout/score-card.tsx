import type { WorkoutScore } from "@squad-six/shared";
import { StyleSheet, View } from "react-native";
import { useCountUp } from "@/components/count-up";
import { T } from "@/components/screen-text";
import { useTheme } from "@/theme/theme";
import { space } from "@/theme/tokens";
import { Block, LapLine } from "./lanes";
import { summarizeScore } from "./score-summary";

type Props = {
  score: WorkoutScore;
  /** A closing line about where the number came from or whether it can still change. */
  footnote?: string;
};

// How the server scored one workout: the total as one huge figure that counts up while a line draws
// across beneath it, then the lines that add up to it and plain-language notes. Display only: every
// number is the server's (summarizeScore formats, never calculates).
export function ScoreCard({ score, footnote }: Props) {
  const t = useTheme();
  const summary = summarizeScore(score);
  const earned = score.status === "accepted";
  const shown = useCountUp(String(score.total));
  return (
    <View style={styles.wrap}>
      {earned ? (
        <View style={styles.hero}>
          <View style={styles.figure} accessible accessibilityRole="header" accessibilityLabel={summary.headline}>
            <T variant="display" numeric numberOfLines={1} adjustsFontSizeToFit style={styles.big}>
              {shown}
            </T>
            <T variant="heading" tone="textMuted">
              Points
            </T>
          </View>
          <LapLine />
        </View>
      ) : (
        <Block>
          <T variant="title" accessibilityRole="header">
            {summary.headline}
          </T>
        </Block>
      )}
      {summary.lines.length > 0 && (
        <View>
          {summary.lines.map((line, i) => (
            <View
              key={line.label}
              style={[styles.line, i < summary.lines.length - 1 && { borderBottomColor: t.color.border, borderBottomWidth: StyleSheet.hairlineWidth }]}
              accessible
              accessibilityLabel={`${line.label}: ${line.value}`}
            >
              <T tone="textMuted" style={styles.grow}>
                {line.label}
              </T>
              <T variant="metric" numeric>
                {line.value}
              </T>
            </View>
          ))}
        </View>
      )}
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
  wrap: { gap: space.md },
  hero: { gap: space.md },
  figure: { flexDirection: "row", alignItems: "baseline", gap: space.sm },
  // One huge figure; shrinks to fit rather than wrapping at the largest text sizes.
  big: { fontSize: 112, lineHeight: 112, letterSpacing: -1, flexShrink: 1 },
  line: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", gap: space.md, minHeight: 48, paddingVertical: space.sm },
  grow: { flexShrink: 1 },
});
