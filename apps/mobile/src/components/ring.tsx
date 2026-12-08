import { useEffect, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { Easing, useAnimatedProps, useReducedMotion, useSharedValue, withDelay, withTiming } from "react-native-reanimated";
import Svg, { Circle } from "react-native-svg";
import { motion } from "@/theme/tokens";

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

type Props = {
  /** Outer diameter in points. */
  size: number;
  /** Line width in points. */
  stroke: number;
  /** How full, 0 to 1 (more than 1 draws a full ring). */
  progress: number;
  color: string;
  track: string;
  /** Wait before filling (ms), to stagger a row of rings. */
  delay?: number;
  /** Dashed track for an open seat. */
  dashed?: boolean;
  /** What sits in the middle (initials, a number). */
  children?: ReactNode;
};

// An activity ring: a track with a rounded arc that sweeps clockwise from 12 o'clock to `progress` when
// it first appears (and to the new value when it changes). Decorative: the caller speaks the numbers.
// Under Reduce Motion it is drawn full at once.
export function Ring({ size, stroke, progress, color, track, delay = 0, dashed = false, children }: Props) {
  const reduced = useReducedMotion();
  const r = (size - stroke) / 2;
  const circumference = 2 * Math.PI * r;
  const target = Math.max(0, Math.min(1, progress));
  const shown = useSharedValue(reduced ? target : 0);

  useEffect(() => {
    shown.set(reduced ? target : withDelay(delay, withTiming(target, { duration: motion.duration.count, easing: Easing.out(Easing.cubic) })));
  }, [target, reduced, delay, shown]);

  const arc = useAnimatedProps(() => ({ strokeDashoffset: circumference * (1 - shown.value) }));

  return (
    <View style={{ width: size, height: size }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Svg width={size} height={size} style={styles.rotate}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={track}
          strokeWidth={dashed ? Math.max(1.5, stroke / 4) : stroke}
          strokeDasharray={dashed ? "4 5" : undefined}
          fill="none"
        />
        {target > 0 && (
          <AnimatedCircle
            cx={size / 2}
            cy={size / 2}
            r={r}
            stroke={color}
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={`${circumference} ${circumference}`}
            animatedProps={arc}
            fill="none"
          />
        )}
      </Svg>
      {children ? <View style={[StyleSheet.absoluteFill, styles.center]}>{children}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  // SVG circles start at 3 o'clock; turn the drawing so the arc starts at 12.
  rotate: { transform: [{ rotate: "-90deg" }] },
  center: { alignItems: "center", justifyContent: "center" },
});
