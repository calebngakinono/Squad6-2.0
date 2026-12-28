import type { ReactNode } from "react";
import type { StyleProp, ViewStyle } from "react-native";
import Animated, { FadeInDown, ZoomIn, type FadeInLeft, type FadeInRight, type FadeInUp } from "react-native-reanimated";
import { motion } from "@/theme/tokens";

type Props = {
  /** Position among the blocks entering together: each waits one stagger step longer. */
  index?: number;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
};

/**
 * An entrance on the shared spring: `landing(FadeInDown).delay(90)`. Reanimated fills in
 * whatever a spring leaves out with its own heavy mass, and the block then shakes for two seconds. Lint keeps
 * `.springify()` to this file.
 */
export function landing(entrance: typeof FadeInDown | typeof FadeInUp | typeof FadeInLeft | typeof FadeInRight) {
  const { damping, stiffness, mass } = motion.spring.enter;
  return entrance.springify().damping(damping).stiffness(stiffness).mass(mass);
}

// A block of a screen that rises into place on a spring when the screen first shows it, one after
// another down the page. Only on first mount (refreshing data does not replay it). Reanimated skips it
// under Reduce Motion.
export function Enter({ index = 0, children, style }: Props) {
  return (
    <Animated.View style={style} entering={landing(FadeInDown).delay(index * motion.stagger)}>
      {children}
    </Animated.View>
  );
}

/** How long a mark waits before it lands, so the screen is there first. */
const BEAT = 700;

/** A mark that lands in its place just now, like today's check after a workout. Without `now` it simply stands there. */
export function Land({ now, children, style }: { now: boolean; children?: ReactNode; style?: StyleProp<ViewStyle> }) {
  const { damping, stiffness, mass } = motion.spring.settle;
  return (
    <Animated.View style={style} entering={now ? ZoomIn.springify().damping(damping).stiffness(stiffness).mass(mass).delay(BEAT) : undefined}>
      {children}
    </Animated.View>
  );
}
