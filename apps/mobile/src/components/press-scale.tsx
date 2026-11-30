import { useState } from "react";
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from "react-native";
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from "react-native-reanimated";
import { motion, state } from "@/theme/tokens";

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

type Props = Omit<PressableProps, "style"> & {
  /** Static styles, or styles that depend on whether it is pressed (colours). */
  style?: StyleProp<ViewStyle> | ((s: { pressed: boolean }) => StyleProp<ViewStyle>);
  /** How far it squeezes when pressed. Default `state.pressedScale`. */
  scaleTo?: number;
};

// A Pressable that squeezes on a spring when touched and springs back on release: every button, tile,
// choice and card that does something. Under Reduce Motion it does not move (colours still change).
// The pressed flag is kept in state (not Pressable's style callback) so the animated style can sit in a
// plain style array, which is what Reanimated expects.
export function PressScale({ style, scaleTo = state.pressedScale, onPressIn, onPressOut, ...rest }: Props) {
  const reduced = useReducedMotion();
  const [pressed, setPressed] = useState(false);
  const scale = useSharedValue(1);
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <AnimatedPressable
      {...rest}
      onPressIn={(e) => {
        setPressed(true);
        if (!reduced) scale.set(withSpring(scaleTo, motion.spring.press));
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        setPressed(false);
        if (!reduced) scale.set(withSpring(1, motion.spring.press));
        onPressOut?.(e);
      }}
      style={[typeof style === "function" ? style({ pressed }) : style, animated]}
    />
  );
}
