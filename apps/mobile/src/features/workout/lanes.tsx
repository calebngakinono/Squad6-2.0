import { useEffect, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from "react-native-reanimated";
import { useCountUp } from "@/components/count-up";
import { T } from "@/components/screen-text";
import { palette, motion, space, type TypeVariant } from "@/theme/tokens";
import { useTheme, type Theme } from "@/theme/theme";

// Small pieces of the workout screens' track language: ruled lanes for figures, a ruled block for text, a
// line that draws across when a result lands, and a line that fills once a minute while recording. They
// read the theme, so inside <Field> (a finished workout) they turn chalk on black by themselves.

/** A block of text opened by a strong lane line, instead of a card. */
export function Block({ children, gap = space.sm }: { children: ReactNode; gap?: number }) {
  const t = useTheme();
  return <View style={[styles.block, { borderTopColor: t.color.borderStrong, gap }]}>{children}</View>;
}

/** Lane lines open and close a stack of figures; hairlines sit between them. */
export function LaneGroup({ children }: { children: ReactNode }) {
  const t = useTheme();
  return <View style={[styles.group, { borderColor: t.color.borderStrong }]}>{children}</View>;
}

type LaneProps = {
  label: string;
  /** The number, already formatted ("5.24"). A value with no digits ("Not recorded") is set quietly. */
  value: string;
  unit?: string;
  /** Where the number came from. Required for any fitness metric (data-integrity rules). */
  source?: string;
  /** The first figure of a group: set larger. */
  big?: boolean;
  /** Count up from zero when it first shows (finished results only; live figures change every second). */
  count?: boolean;
  last?: boolean;
};

/** One figure as a lane: its name and source on the left, the number large on the right. */
export function Lane({ label, value, unit, source, big = false, count = false, last = false }: LaneProps) {
  const t = useTheme();
  const missing = !/\d/.test(value);
  return (
    <View
      style={[styles.lane, !last && { borderBottomColor: t.color.border, borderBottomWidth: StyleSheet.hairlineWidth }]}
      accessible
      accessibilityLabel={[label, unit ? `${value} ${unit}` : value, source].filter(Boolean).join(", ")}
    >
      <View style={styles.laneText}>
        <T variant="label">{label}</T>
        {source ? (
          <T variant="caption" tone="textMuted">
            {source}
          </T>
        ) : null}
      </View>
      <View style={styles.figure}>
        {missing ? (
          <T variant="headline" tone="textMuted" align="right">
            {value}
          </T>
        ) : (
          <Figure value={value} variant={big ? "display" : "metric"} count={count} />
        )}
        {unit && !missing ? (
          <T variant="label" tone="textMuted">
            {unit}
          </T>
        ) : null}
      </View>
    </View>
  );
}

function Figure({ value, variant, count }: { value: string; variant: TypeVariant; count: boolean }) {
  return count ? <Counted value={value} variant={variant} /> : <T variant={variant} numeric>{value}</T>;
}

function Counted({ value, variant }: { value: string; variant: TypeVariant }) {
  const shown = useCountUp(value);
  return (
    <T variant={variant} numeric>
      {shown}
    </T>
  );
}

/**
 * The finish line drawing itself across, with the athlete's volt mark at its tip. The result's one
 * authored motion, together with the points counting up. Under Reduce Motion it is simply drawn.
 */
export function LapLine() {
  const t = useTheme();
  const reduced = useReducedMotion();
  const drawn = useSharedValue(reduced ? 1 : 0);
  useEffect(() => {
    if (!reduced) drawn.value = withDelay(motion.duration.fast, withTiming(1, { duration: motion.duration.count, easing: Easing.out(Easing.cubic) }));
  }, [reduced, drawn]);
  const fill = useAnimatedStyle(() => ({ width: `${drawn.value * 100}%` }));
  return (
    <View style={[styles.lap, { backgroundColor: t.color.border }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Animated.View style={[styles.lapFill, { backgroundColor: t.color.text }, fill]}>
        <View style={[styles.lapTip, { backgroundColor: t.color.accentText }]} />
      </Animated.View>
    </View>
  );
}

/** While recording: a lane that fills once a minute (a lap of the clock, drawn from the timer, nothing measured). */
export function MinuteLine({ seconds, paused }: { seconds: number; paused: boolean }) {
  const t = useTheme();
  return (
    <View style={[styles.minute, { backgroundColor: t.color.border }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View style={{ width: `${((seconds % 60) / 60) * 100}%`, height: "100%", backgroundColor: paused ? t.color.textMuted : t.color.accentText }} />
    </View>
  );
}

/** Native header look for a screen on the floodlit field (the header sits outside <Field>, so it is set by hand). */
export function fieldHeader(text: Theme["text"]) {
  const heading = text("heading");
  return {
    headerStyle: { backgroundColor: palette.field.background },
    headerTintColor: palette.field.text,
    headerTitleStyle: { color: palette.field.text, fontFamily: heading.fontFamily, fontSize: heading.fontSize, fontWeight: heading.fontWeight },
    contentStyle: { backgroundColor: palette.field.background },
  } as const;
}

const styles = StyleSheet.create({
  block: { borderTopWidth: 2, paddingTop: space.md },
  group: { borderTopWidth: 2, borderBottomWidth: 2 },
  lane: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: space.md, minHeight: 64, paddingVertical: space.sm + space.xs },
  laneText: { flexShrink: 1, gap: 1 },
  figure: { flexDirection: "row", alignItems: "baseline", gap: space.xs, flexShrink: 1, justifyContent: "flex-end" },
  lap: { height: 6, borderRadius: 3, overflow: "hidden" },
  lapFill: { height: "100%", borderRadius: 3, alignItems: "flex-end", justifyContent: "center" },
  lapTip: { width: 14, height: "100%", borderRadius: 3 },
  minute: { height: 4, borderRadius: 2, overflow: "hidden" },
});
