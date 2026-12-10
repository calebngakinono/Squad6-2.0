import { StyleSheet, View } from "react-native";
import Animated, { Easing, FadeIn, useReducedMotion } from "react-native-reanimated";
import { T } from "@/components/screen-text";
import { useTheme } from "@/theme/theme";
import { motion, radius, space } from "@/theme/tokens";

type Props = {
  /** Days trained per week, oldest first; the last is this week. */
  weeks: { week_start: string; days: number }[];
  /** The weekly goal, drawn as a line; null without one. */
  goal: number | null;
};

const HEIGHT = 72;

// The last weeks as a bar chart: one rounded bar per week, its height the days trained (out of 7), accent
// when the goal was reached, and this week's bar outlined. A dashed line marks the goal. The bars grow
// from the baseline when the chart appears. Decorative: the tile around it speaks the summary.
export function WeekBars({ weeks, goal }: Props) {
  const t = useTheme();
  const reduced = useReducedMotion();
  const last = weeks.length - 1;
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.wrap}>
      <View style={styles.chart}>
        {goal !== null && goal <= 7 && <View style={[styles.goal, { bottom: (goal / 7) * HEIGHT, borderColor: t.color.borderStrong }]} />}
        {weeks.map((w, i) => {
          const h = Math.max(4, (Math.min(7, w.days) / 7) * HEIGHT);
          const hit = goal !== null && w.days >= goal;
          return (
            <View key={w.week_start} style={styles.slot}>
              <Animated.View
                entering={reduced ? undefined : FadeIn.duration(motion.duration.base).delay(i * 30).easing(Easing.out(Easing.quad))}
                style={[
                  styles.bar,
                  { height: h, backgroundColor: w.days === 0 ? t.color.track : hit ? t.color.accentText : t.color.accentSoftPressed },
                  i === last && { borderWidth: 2, borderColor: t.color.accentText },
                ]}
              />
            </View>
          );
        })}
      </View>
      <View style={styles.axis}>
        <T variant="caption" tone="textMuted">
          {`${weeks.length} weeks ago`}
        </T>
        <T variant="caption" tone="textMuted">
          This week
        </T>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.xs },
  chart: { height: HEIGHT, flexDirection: "row", alignItems: "flex-end", gap: 5 },
  slot: { flex: 1, alignItems: "stretch", justifyContent: "flex-end", height: "100%" },
  bar: { borderRadius: radius.pill, width: "100%" },
  goal: { position: "absolute", left: 0, right: 0, borderTopWidth: 1, borderStyle: "dashed" },
  axis: { flexDirection: "row", justifyContent: "space-between" },
});
