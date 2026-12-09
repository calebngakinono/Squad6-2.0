import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { T } from "@/components/screen-text";
import { haptic } from "@/lib/haptics";
import { useTheme } from "@/theme/theme";
import { space } from "@/theme/tokens";
import type { ProgressSeries } from "./records";
import { formatSeconds, formatWeight, type WeightUnit } from "./units";

const HEIGHT = 112;
const BAR = 24; // never wider: the rest of each slot is air

const TITLE: Record<ProgressSeries["kind"], string> = {
  e1rm: "Estimated 1-rep max",
  weight: "Heaviest set",
  reps: "Most reps in a set",
  time: "Longest hold",
};

const day = (at: number) => new Date(at).toLocaleDateString(undefined, { month: "short", day: "numeric" });

// One exercise's progress over its last workouts: a bar per workout from a zero baseline, so heights
// compare honestly. Only the latest and the best carry a number; tap any bar to read its value and day.
// The sessions listed under the chart are the table view of the same numbers. One series, so no legend:
// the title says what is plotted. It sits bare under its heading, drawn on a lane line, with no card.
// The bars are volt: it is the person's own progress. Entered by the person (manual), never used for points.
export function ProgressChart({ series, unit }: { series: ProgressSeries; unit: WeightUnit }) {
  const t = useTheme();
  const { points, kind } = series;
  const [picked, setPicked] = useState<number | null>(null);
  const max = Math.max(...points.map((p) => p.value), 1);
  const bestIndex = points.reduce((b, p, i) => (p.value > points[b].value ? i : b), 0);
  const last = points.length - 1;
  const text = (v: number) => (kind === "time" ? formatSeconds(Math.round(v)) : kind === "reps" ? `${Math.round(v)}` : formatWeight(Math.round(v * 2) / 2, unit));
  const first = points[0];
  const summary = `${TITLE[kind]} over your last ${points.length} workouts: ${text(first.value)} on ${day(first.at)}, ${text(points[last].value)} on ${day(points[last].at)}, best ${text(points[bestIndex].value)}.`;
  const shown = picked ?? last;

  return (
    <View style={styles.wrap}>
      <View style={styles.head}>
        <T variant="label">{TITLE[kind]}</T>
        <T variant="small" tone="textMuted" numeric accessibilityLiveRegion="polite">
          {`${day(points[shown].at)} · ${text(points[shown].value)}`}
        </T>
      </View>
      <View style={[styles.plot, { borderBottomColor: t.color.borderStrong }]} accessible accessibilityRole="image" accessibilityLabel={summary}>
        {points.map((p, i) => {
          const h = Math.max(4, (p.value / max) * (HEIGHT - 22));
          const labelled = i === last || i === bestIndex;
          return (
            <Pressable
              key={p.at}
              style={styles.slot}
              hitSlop={{ top: HEIGHT }}
              onPress={() => {
                haptic.select();
                setPicked(i === picked ? null : i);
              }}
              importantForAccessibility="no-hide-descendants"
              accessibilityElementsHidden
            >
              {labelled ? (
                <T variant="caption" tone="textMuted" numeric numberOfLines={1} style={styles.value}>
                  {text(p.value)}
                </T>
              ) : null}
              <View style={[styles.bar, { height: h, backgroundColor: t.color.accentText, opacity: picked === null || picked === i ? 1 : 0.45 }]} />
            </Pressable>
          );
        })}
      </View>
      <View style={styles.axis} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <T variant="caption" tone="textMuted">
          {day(first.at)}
        </T>
        <T variant="caption" tone="textMuted">
          {day(points[last].at)}
        </T>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.sm },
  head: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", gap: space.sm, flexWrap: "wrap" },
  plot: { height: HEIGHT, flexDirection: "row", alignItems: "flex-end", gap: 2, borderBottomWidth: 2 },
  slot: { flex: 1, alignItems: "center", justifyContent: "flex-end", gap: space.xxs },
  value: { textAlign: "center" },
  bar: { width: "100%", maxWidth: BAR, borderTopLeftRadius: 2, borderTopRightRadius: 2 },
  axis: { flexDirection: "row", justifyContent: "space-between" },
});
