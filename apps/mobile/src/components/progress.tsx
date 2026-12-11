import { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from "react-native-reanimated";
import { useTheme } from "@/theme/theme";
import { motion, radius } from "@/theme/tokens";

type Props = {
  /** Steps done so far, including the current one. */
  value: number;
  total: number;
  /** Spoken label, e.g. "Setup progress". */
  label: string;
};

// A thin bar showing where someone is in a short sequence of steps (onboarding). It glides to each new
// step on a spring. Only for counting steps in the app itself, never for fitness goals or anything the
// app would have to estimate.
export function Progress({ value, total, label }: Props) {
  const t = useTheme();
  const reduced = useReducedMotion();
  const share = total > 0 ? Math.min(1, Math.max(0, value / total)) : 0;
  const width = useSharedValue(share);
  useEffect(() => {
    width.value = reduced ? share : withSpring(share, motion.spring.settle);
  }, [share, reduced, width]);
  const fill = useAnimatedStyle(() => ({ width: `${width.value * 100}%` }));
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: total, now: value, text: `Step ${value} of ${total}` }}
      style={[styles.track, { backgroundColor: t.color.track }]}
    >
      <Animated.View style={[styles.fill, { backgroundColor: t.color.accentText }, fill]} />
    </View>
  );
}

const styles = StyleSheet.create({
  track: { height: 6, borderRadius: radius.pill, overflow: "hidden" },
  fill: { height: "100%", borderRadius: radius.pill },
});
