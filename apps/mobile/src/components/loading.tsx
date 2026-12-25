import { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { cancelAnimation, Easing, FadeIn, ReduceMotion, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from "react-native-reanimated";
import Svg from "react-native-svg";
import { T } from "@/components/screen-text";
import { loader } from "@/theme/print-files";
import type { Layer } from "@/theme/prints";
import { useTheme } from "@/theme/theme";
import { motion, space } from "@/theme/tokens";
import { Shapes } from "./print";

type Props = {
  /** What is loading, spoken by screen readers and shown under the picture ("Loading standings"). */
  label: string;
  /** Fill the screen and center (a whole screen waiting) instead of a block in the flow. */
  fill?: boolean;
  /** Only the line, for a page whose own picture has the sun in it. */
  line?: boolean;
};

// The one loading look: the sun goes behind our ridge and comes up again, over a short line saying what is coming.
// It waits a moment before it shows, so what loads at once doesn't flicker. Small waits inside a control keep the phone's
// own spinner.
export function Loading({ label, fill = false, line = false }: Props) {
  if (line) {
    return (
      <Animated.View entering={LATER} accessible accessibilityLabel={label} accessibilityRole="progressbar">
        <T variant="small" tone="textSecondary">
          {label}
        </T>
      </Animated.View>
    );
  }
  return (
    <View style={[styles.wrap, fill && styles.fill]} accessible accessibilityLabel={label} accessibilityRole="progressbar">
      <Animated.View entering={LATER} style={styles.shown}>
        <SunAndRidge />
        <T variant="small" tone="textMuted" align="center">
          {label}
        </T>
      </Animated.View>
    </View>
  );
}

/** Under Reduce Motion too, where a flicker is worst: a fade doesn't move anything. */
const LATER = FadeIn.delay(motion.duration.base).duration(motion.duration.slow).reduceMotion(ReduceMotion.Never);

const { size: [WIDE, TALL], art } = loader.ridge.drawing() as { size: [number, number]; art: Layer[] };
/** The drawing is in tenths of a point. */
const width = WIDE / 10, height = TALL / 10;
/** Where the ridge meets the water: the sun is only seen above it. */
const SHORE = 34;
const SUN = 15;
/** The moment the sun hangs between the summits. It stays there when the phone asks for less motion. */
const REST = 0.38;

function SunAndRidge() {
  const { mode } = useTheme();
  const reduced = useReducedMotion();
  const at = useSharedValue(REST);
  useEffect(() => {
    if (reduced) return;
    at.set(0);
    at.set(withRepeat(withTiming(1, { duration: 2600, easing: Easing.linear }), -1));
    return () => {
      cancelAnimation(at);
      at.set(REST);
    };
  }, [reduced, at]);
  const sun = useAnimatedStyle(() => ({
    transform: [{ translateX: 11 + 50 * at.value - SUN / 2 }, { translateY: 40 - 29 * Math.sin(Math.PI * at.value) - SUN / 2 }],
  }));
  return (
    <View style={{ width, height }}>
      <View style={styles.sky}>
        <Animated.View style={[styles.sun, sun]} />
      </View>
      <Svg width={width} height={height} viewBox={`0 0 ${WIDE} ${TALL}`} style={StyleSheet.absoluteFill}>
        <Shapes art={art} ink={(tone) => RIDGE[mode === "light" ? "light" : "dark"][tone as "lit" | "shade"]} id="ridge" />
      </Svg>
    </View>
  );
}

const RIDGE = { dark: { lit: "#AFC1D1", shade: "#2B4A68" }, light: { lit: "#D9D2C8", shade: "#6E665D" } };

const styles = StyleSheet.create({
  wrap: { alignItems: "center", paddingVertical: space.xl },
  shown: { alignItems: "center", gap: space.sm },
  fill: { flex: 1, justifyContent: "center" },
  sky: { position: "absolute", top: 0, left: 0, right: 0, height: SHORE, overflow: "hidden" },
  sun: { width: SUN, height: SUN, borderRadius: SUN / 2, backgroundColor: "#FF8250" },
});

// Static placeholders reserve space without an endless shimmer in a scroll view.
export function Skeleton({ label }: { label: string }) {
  const { color } = useTheme();
  return (
    <View accessible accessibilityLabel={label} accessibilityRole="progressbar" accessibilityState={{ busy: true }} style={skeleton.wrap}>
      <View style={[skeleton.line, { width: "44%", backgroundColor: color.surfaceRaised }]} />
      <View style={[skeleton.line, { width: "84%", backgroundColor: color.surface }]} />
    </View>
  );
}

const skeleton = StyleSheet.create({
  wrap: { gap: space.inset, paddingVertical: space.md },
  line: { height: space.md, borderRadius: space.xs },
});
