import { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { haptic } from "@/lib/haptics";
import { useTheme } from "@/theme/theme";
import { motion, radius } from "@/theme/tokens";

type Props = {
  /** Outer diameter in points. */
  size?: number;
  /** Plays the success haptic as it lands. Default true. */
  buzz?: boolean;
};

// The "you did it" moment: an accent ring that springs in, a check that pops inside it, then two soft
// pulses going out. Decorative (hidden from screen readers; the heading next to it says what
// happened). Under Reduce Motion it simply appears.
export function CelebrationRing({ size = 132, buzz = true }: Props) {
  const t = useTheme();
  const reduced = useReducedMotion();
  const scale = useSharedValue(reduced ? 1 : 0.4);
  const tick = useSharedValue(reduced ? 1 : 0);
  const pulse = useSharedValue(0);

  useEffect(() => {
    const id = buzz ? setTimeout(haptic.success, reduced ? 0 : motion.duration.base) : undefined;
    if (!reduced) {
      scale.value = withSpring(1, motion.spring.settle);
      tick.value = withDelay(motion.duration.base, withSpring(1, motion.spring.settle));
      pulse.value = withDelay(motion.duration.slow, withRepeat(withTiming(1, { duration: 1100, easing: Easing.out(Easing.quad) }), 2, false));
    }
    return () => clearTimeout(id);
  }, [buzz, reduced, scale, tick, pulse]);

  const ring = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const check = useAnimatedStyle(() => ({ opacity: tick.value, transform: [{ scale: 0.5 + tick.value * 0.5 }, { rotate: "-45deg" }] }));
  // Starts invisible (pulse 0 and 1 are both transparent), so a finished repeat leaves no trace.
  const halo = useAnimatedStyle(() => ({
    opacity: pulse.value > 0 ? 0.55 * (1 - pulse.value) : 0,
    transform: [{ scale: 1 + pulse.value * 0.45 }],
  }));

  const stroke = Math.round(size * 0.09);
  return (
    <View style={[styles.wrap, { width: size, height: size }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Animated.View style={[StyleSheet.absoluteFill, styles.round, { borderWidth: stroke, borderColor: t.color.accentText }, halo]} />
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          styles.round,
          styles.center,
          { borderWidth: stroke, borderColor: t.color.accent, backgroundColor: t.color.accentSoft, boxShadow: `0px 0px 36px ${t.color.glow}` },
          ring,
        ]}
      >
        <Animated.View
          style={[
            { width: size * 0.34, height: size * 0.18, borderLeftWidth: stroke, borderBottomWidth: stroke, borderColor: t.color.accentText, marginTop: -size * 0.06 },
            check,
          ]}
        />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignSelf: "center" },
  round: { borderRadius: radius.pill },
  center: { alignItems: "center", justifyContent: "center" },
});
