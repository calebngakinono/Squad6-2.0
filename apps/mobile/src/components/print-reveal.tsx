import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from "react-native-reanimated";
import type { Artwork } from "@/theme/prints";
import { motion } from "@/theme/tokens";
import { Print } from "./print";

type Props = {
  /** What was earned. It gets its colors once, and has them from then on. */
  id: string;
  artwork: Artwork;
  width: number;
  words?: string | null;
  /** Whether it is in sight. The colors wait for that. */
  seen: boolean;
  /** How many others go first. */
  order?: number;
};

// A print that was earned just now: the proof in one ink that stood for it until today, and then its colors rolling up over
// it, from the ground to the sky.
export function PrintReveal({ id, artwork, width, words, seen, order = 0 }: Props) {
  const height = (width * 5) / 4;
  const [had] = useState(() => colored.has(id));
  const still = useReducedMotion();
  const rolled = useSharedValue(still || had ? 1 : 0);
  useEffect(() => {
    if (!seen || had) return;
    colored.add(id);
    rolled.set(withDelay(motion.duration.reveal + order * motion.duration.reveal, withTiming(1, { duration: ROLL, easing: Easing.inOut(Easing.cubic) })));
  }, [seen, had, id, order, rolled]);
  // A window that comes up from below, with the picture held still behind it.
  const window = useAnimatedStyle(() => ({ transform: [{ translateY: height * (1 - rolled.get()) }] }));
  const picture = useAnimatedStyle(() => ({ transform: [{ translateY: -height * (1 - rolled.get()) }] }));
  return (
    <View style={{ width, height }}>
      <Print artwork={artwork} width={width} proof />
      <View style={styles.sheet} pointerEvents="none">
        <Animated.View style={[styles.sheet, window]}>
          <Animated.View style={picture}>
            <Print artwork={artwork} width={width} words={words} />
          </Animated.View>
        </Animated.View>
      </View>
    </View>
  );
}

const ROLL = 1100;
/** What got its colors since the app started. */
const colored = new Set<string>();

const styles = StyleSheet.create({
  sheet: { position: "absolute", inset: 0, overflow: "hidden" },
});
