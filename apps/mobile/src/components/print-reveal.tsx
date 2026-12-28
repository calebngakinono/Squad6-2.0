import { useEffect, useEffectEvent, useState } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { setOpened, wasOpened } from "@/features/achievements/opened";
import type { Artwork } from "@/theme/prints";
import { motion } from "@/theme/tokens";
import { Print } from "./print";

type Props = {
  /** What was earned. It gets its colors once on this phone, and has them from then on. */
  id: string;
  artwork: Artwork;
  width: number;
  words?: string | null;
  /** Whether it is in sight. The colors wait for that. */
  seen: boolean;
  /** How many others go first. */
  order?: number;
  /** When it has all of them. Not for one that had them before. */
  onColored?: () => void;
};

// A print that was earned just now: the proof in one ink that stood for it until today, and then its colors rolling up over
// it, from the ground to the sky.
export function PrintReveal({ id, artwork, width, words, seen, order = 0, onColored }: Props) {
  const height = (width * 5) / 4;
  const [had] = useState(() => wasOpened(id));
  const still = useReducedMotion();
  const rolled = useSharedValue(still || had ? 1 : 0);
  const colored = useEffectEvent(() => onColored?.());
  useEffect(() => {
    if (!seen || had) return;
    setOpened(id);
    const done = () => colored();
    if (still) return done();
    const roll = withTiming(1, { duration: ROLL + width * PER_POINT, easing: Easing.inOut(Easing.cubic) }, (whole) => {
      if (whole) scheduleOnRN(done);
    });
    rolled.set(withDelay(motion.duration.reveal * (1 + order), roll));
  }, [seen, had, still, id, order, width, rolled]);
  // A window that comes up from below, with the picture held still behind it.
  const window = useAnimatedStyle(() => ({ transform: [{ translateY: height * (1 - rolled.get()) }] }));
  const picture = useAnimatedStyle(() => ({ transform: [{ translateY: -height * (1 - rolled.get()) }] }));
  return (
    <View style={{ width, height }}>
      <Print artwork={artwork} width={width} inked={0} />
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

/** The roller takes longer over a larger print. */
const ROLL = 700;
const PER_POINT = 2.8;

const styles = StyleSheet.create({
  sheet: { position: "absolute", inset: 0, overflow: "hidden" },
});
