import { joinParts } from "@squad-six/shared";
import { useState } from "react";
import { Pressable, StyleSheet, useWindowDimensions, View } from "react-native";
import Svg, { Circle, Line, Polyline } from "react-native-svg";
import { T } from "@/components/screen-text";
import { haptic } from "@/lib/haptics";
import { useTheme } from "@/theme/theme";
import { space, type } from "@/theme/tokens";
import { plot, type ProgressSeries } from "./records";
import { formatSeconds, formatWeight, type WeightUnit } from "./units";

const HEIGHT = 96;
const DOT = 4.5;
/** Room for the ring around the first and last dot. */
const EDGE = 8;
/** The box a number is centred in over its dot; nearer to a side than SIDE, it lines up with that side instead. */
const VALUE = 120;
const SIDE = 36;
/** Closer than this, two numbers above the line would touch. */
const APART = 72;

const TITLE: Record<ProgressSeries["kind"], string> = {
  e1rm: "Estimated 1-rep max",
  weight: "Heaviest set",
  reps: "Most reps in a set",
  time: "Longest hold",
};

const day = (at: number) => new Date(at).toLocaleDateString("en-US", { month: "short", day: "numeric" });

// One exercise over its last workouts, as a line by date. The best and the latest carry their number, on the side the line
// doesn't come from; tapping anywhere reads the nearest workout in the heading instead. The sessions listed under it say
// the same in words. Entered by the person, never used for points.
export function ProgressChart({ series, unit }: { series: ProgressSeries; unit: WeightUnit }) {
  const t = useTheme();
  const { fontScale } = useWindowDimensions();
  const { points, kind } = series;
  const [width, setWidth] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const text = (v: number) => (kind === "time" ? formatSeconds(Math.round(v)) : kind === "reps" ? `${Math.round(v)}` : formatWeight(Math.round(v * 2) / 2, unit));
  const last = points.length - 1;
  const best = points.reduce((b, p, i) => (p.value > points[b].value ? i : b), 0);
  const at = plot(points, Math.max(0, width - 2 * EDGE), HEIGHT).map((p) => ({ x: p.x + EDGE, y: p.y + EDGE }));
  const named = picked !== null ? [] : best !== last && at[last].x - at[best].x >= APART * fontScale ? [best, last] : [last];
  const words = type.caption.lineHeight * fontScale;
  // The line comes down to the last dot, so its number goes under it.
  const falls = points[last].value < points[last - 1].value;
  const tall = HEIGHT + 2 * EDGE + (falls ? words : 0);
  const summary = `${TITLE[kind]}, last ${points.length} workouts: ${text(points[0].value)} on ${day(points[0].at)}, ${text(points[last].value)} on ${day(points[last].at)}, best ${text(points[best].value)}.`;

  const beside = (x: number) => (x < SIDE * fontScale ? styles.start : width - x < SIDE * fontScale ? styles.end : { left: x - VALUE / 2 });

  const pick = (x: number) => {
    haptic.select();
    const near = at.reduce((b, p, i) => (Math.abs(p.x - x) < Math.abs(at[b].x - x) ? i : b), 0);
    setPicked(near === picked ? null : near);
  };

  return (
    <View style={styles.wrap}>
      <View style={styles.head}>
        <T variant="label">{TITLE[kind]}</T>
        <T variant="small" tone="textMuted" numeric accessibilityLiveRegion="polite">
          {picked === null ? `Last ${points.length} workouts` : joinParts(day(points[picked].at), text(points[picked].value))}
        </T>
      </View>
      <Pressable
        accessibilityRole="image"
        accessibilityLabel={summary}
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        onPress={(e) => pick(e.nativeEvent.locationX)}
        // The best one's number sits above its dot, so there is a line of text free on top.
        style={{ paddingTop: words, minHeight: tall + words }}
      >
        {width > 0 ? (
          <View pointerEvents="none">
            <Svg width={width} height={tall}>
              <Line x1={0} x2={width} y1={tall - 0.5} y2={tall - 0.5} stroke={t.color.border} />
              {picked !== null ? <Line x1={at[picked].x} x2={at[picked].x} y1={at[picked].y} y2={tall} stroke={t.color.borderStrong} /> : null}
              <Polyline points={at.map((p) => `${p.x},${p.y}`).join(" ")} fill="none" stroke={t.color.accentText} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
              {at.map((p, i) => (
                <Circle key={points[i].at} cx={p.x} cy={p.y} r={picked === i ? DOT + 1.5 : DOT} fill={t.color.accentText} stroke={t.color.background} strokeWidth={2} />
              ))}
            </Svg>
            {named.map((i) => (
              <T
                key={i}
                variant="caption"
                numeric
                numberOfLines={1}
                style={[styles.value, i === last && falls ? { top: at[i].y + EDGE } : { bottom: tall - at[i].y + EDGE }, beside(at[i].x)]}
              >
                {text(points[i].value)}
              </T>
            ))}
          </View>
        ) : null}
      </Pressable>
      <View style={styles.axis} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <T variant="caption" tone="textMuted">
          {day(points[0].at)}
        </T>
        <T variant="caption" tone="textMuted">
          {day(points[last].at)}
        </T>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.xs },
  head: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", columnGap: space.md, flexWrap: "wrap" },
  value: { position: "absolute", width: VALUE, textAlign: "center" },
  start: { left: 0, textAlign: "left" },
  end: { right: 0, textAlign: "right" },
  axis: { flexDirection: "row", justifyContent: "space-between" },
});
