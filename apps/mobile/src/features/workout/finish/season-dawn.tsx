import { seasonOf } from "@squad-six/shared";
import { useId } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { useAnimatedStyle, type SharedValue } from "react-native-reanimated";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import { SeasonArt } from "@/components/season-art";
import { seasonPrint } from "@/theme/seasons";
import { palette } from "@/theme/tokens";
import { Stars } from "../sunrise";

const INK = palette.field.background;
/** The print's height for its width: the sun then stands clear of a large figure on its left. */
const SHAPE = 0.85;
/** Its foreground is dark enough for words. This much of it goes below the picture, where the name of the workout begins. */
const CUT = 30;
/** As dark as the night over it gets: the place can still be made out. */
const NIGHT = 0.74;

type Props = {
  width: number;
  height: number;
  /** The day of the workout: the place is its season's. */
  day: string;
  /** The light: 0 at night, 1 for the print as it is. */
  up: SharedValue<number>;
};

// The picture of a workout that has no sets to draw mountains from, like a run or a class: its season's own print. It lies
// in the dark until the workout is in, and then the night goes. Decorative: the words on it say the same.
export function SeasonDawn({ width, height, day, up }: Props) {
  const id = `top${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const tall = Math.round(width * SHAPE);
  const top = height + CUT - tall;
  const soft = Math.round(tall * 0.34);
  const night = useAnimatedStyle(() => ({ opacity: Math.min(NIGHT, 1 - up.get()) }));
  return (
    <View style={[StyleSheet.absoluteFill, styles.ground]} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View style={[styles.wide, { top, height: tall }]}>
        <SeasonArt print={seasonPrint(seasonOf(day).id)} words="corner" />
      </View>
      {/* Its sky goes on above it, up to the clock. */}
      <Svg width={width} height={soft} style={[styles.wide, { top }]}>
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={INK} />
            <Stop offset="0.35" stopColor={INK} stopOpacity={0.7} />
            <Stop offset="1" stopColor={INK} stopOpacity={0} />
          </LinearGradient>
        </Defs>
        <Rect width={width} height={soft} fill={`url(#${id})`} />
      </Svg>
      <Animated.View style={[StyleSheet.absoluteFill, styles.ground, night]}>
        <Stars width={width} height={height} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  ground: { backgroundColor: INK },
  wide: { position: "absolute", left: 0, right: 0 },
});
