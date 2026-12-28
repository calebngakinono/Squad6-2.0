import { useEffect, useId } from "react";
import { Image, StyleSheet, useWindowDimensions, View } from "react-native";
import Animated, { Easing, FadeIn, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import { currentSeason } from "@/lib/today";
import { seasonPrint } from "@/theme/seasons";
import { minTouch, motion, palette, space } from "@/theme/tokens";

const INK = palette.field.background;
/** Every season's print has its sun this far across. */
const SUN = 0.7;
/** The top of the highest of the four suns (winter's), as a share of the picture's height. */
const SUN_TOP = 0.22;
/** How far across the screen the sun stands once you reach it. */
const SUN_ON_SCREEN = 0.6;
/** The height over which the picture fades into the ground above the words. */
const FADE = 132;

type Props = {
  /** 0 in the dark foothills at the picture's left edge, 1 at the sun. */
  at: number;
  /** Where the words start, from the top of the picture. The ground rises to meet them. Null until there are any: the picture then stands at its full height, about where the welcome leaves it. */
  horizon: number | null;
};

// This season's print behind the whole of onboarding. It moves only when the person does: each answer takes the
// view a little further along the ridge, from the dark foothills to the sun, which comes up with the finished plan.
// Place it first inside a screen's scrolling content.
export function Landscape({ at, horizon }: Props) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const tall = Math.round(Math.max(height * 0.54, width));
  // The prints are twice as wide as they are tall.
  const wide = tall * 2;
  const arrival = Math.max(0, Math.min(wide - width, wide * SUN - width * SUN_ON_SCREEN));

  // Low enough for the sun to rise clear of the header.
  const drop = Math.max(0, Math.round(insets.top + space.md + minTouch + space.sm - tall * SUN_TOP));

  const target = -Math.round(at * arrival);
  const x = useSharedValue(target);
  useEffect(() => {
    if (reduced) {
      x.set(target);
      return;
    }
    // A short step is quick; the way back from the sun to the foothills takes its time.
    const far = Math.min(1, Math.abs(x.get() - target) / Math.max(1, arrival));
    x.set(withTiming(target, { duration: motion.duration.reveal + far * 700, easing: Easing.inOut(Easing.cubic) }));
  }, [arrival, reduced, target, x]);

  const y = useSharedValue(tall);
  useEffect(() => {
    const to = horizon ?? tall;
    y.set(reduced ? to : withTiming(to, { duration: motion.duration.slow, easing: Easing.out(Easing.cubic) }));
  }, [horizon, reduced, tall, y]);

  // The picture stands on the ground: with few words on screen it comes down to meet them.
  const view = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }, { translateY: Math.max(drop, y.get() - tall) }] }));
  const ground = useAnimatedStyle(() => ({ transform: [{ translateY: y.get() - FADE }] }));

  return (
    <Animated.View
      entering={FadeIn.duration(motion.duration.count)}
      pointerEvents="none"
      style={[styles.layer, { height }]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Animated.View style={[{ width: wide, height: tall }, view]}>
        <Image source={seasonPrint(currentSeason().id).source()} resizeMode="cover" style={styles.print} accessible={false} accessibilityIgnoresInvertColors />
        {/* The sky darkens behind the clock and the way back, and both edges of the picture end in the ground. */}
        <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
          <Defs>
            <LinearGradient id={`sky${id}`} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={INK} stopOpacity={1} />
              <Stop offset="0.12" stopColor={INK} stopOpacity={0.5} />
              <Stop offset="0.3" stopColor={INK} stopOpacity={0} />
              <Stop offset="0.72" stopColor={INK} stopOpacity={0} />
              <Stop offset="1" stopColor={INK} stopOpacity={1} />
            </LinearGradient>
          </Defs>
          <Rect width="100%" height="100%" fill={`url(#sky${id})`} />
        </Svg>
      </Animated.View>
      <Animated.View style={[styles.layer, ground]}>
        <Svg width="100%" height={FADE}>
          <Defs>
            <LinearGradient id={`fade${id}`} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={INK} stopOpacity={0} />
              <Stop offset="0.35" stopColor={INK} stopOpacity={0.22} />
              <Stop offset="0.7" stopColor={INK} stopOpacity={0.78} />
              <Stop offset="1" stopColor={INK} stopOpacity={1} />
            </LinearGradient>
          </Defs>
          <Rect width="100%" height="100%" fill={`url(#fade${id})`} />
        </Svg>
        <View style={{ height, backgroundColor: INK }} />
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  layer: { position: "absolute", top: 0, left: 0, right: 0, overflow: "hidden" },
  print: { width: "100%", height: "100%" },
});
