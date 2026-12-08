import type { ReactNode } from "react";
import type { StyleProp, ViewStyle } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { motion } from "@/theme/tokens";

type Props = {
  /** Position among the blocks entering together: each waits one stagger step longer. */
  index?: number;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
};

// A block of a screen that rises into place on a spring when the screen first shows it, one after
// another down the page. Only on first mount (refreshing data does not replay it). Reanimated skips it
// under Reduce Motion.
export function Enter({ index = 0, children, style }: Props) {
  return (
    <Animated.View
      style={style}
      entering={FadeInDown.springify()
        .damping(motion.spring.settle.damping + 4)
        .stiffness(motion.spring.settle.stiffness)
        .delay(index * motion.stagger)}
    >
      {children}
    </Animated.View>
  );
}
