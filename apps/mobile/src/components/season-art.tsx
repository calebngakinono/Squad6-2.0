import { useId } from "react";
import { Image, StyleSheet, View } from "react-native";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import type { SeasonPrint } from "@/theme/seasons";
import { palette } from "@/theme/tokens";

/** Where words stand on it, and so where it is darker: along the left side, or only in the upper left corner. */
const SHADES = {
  side: { from: { x1: "0%", y1: "64%", x2: "72%", y2: "36%" }, dark: [0.94, 0.67] },
  corner: { from: { x1: "0%", y1: "0%", x2: "62%", y2: "74%" }, dark: [0.72, 0.46] },
} as const;

// Place inside a sized header or share image. Only the selected print is resolved.
// Two scrims keep the title legible on long wraps and fade the foreground into navy.
export function SeasonArt({ print, words = "side" }: { print: SeasonPrint; words?: keyof typeof SHADES }) {
  const { from, dark } = SHADES[words];
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const ink = palette.field.background;
  return (
    <View pointerEvents="none" style={[styles.layer, { backgroundColor: ink }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Image source={print.source()} resizeMode="cover" style={styles.image} accessible={false} accessibilityIgnoresInvertColors />
      <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id={`edge${id}`} {...from}>
            <Stop offset="0" stopColor={ink} stopOpacity={dark[0]} />
            <Stop offset="0.62" stopColor={ink} stopOpacity={dark[1]} />
            <Stop offset="1" stopColor={ink} stopOpacity={0} />
          </LinearGradient>
          <LinearGradient id={`floor${id}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0" stopColor={ink} stopOpacity={0.42} />
            <Stop offset="0.32" stopColor={ink} stopOpacity={0} />
            <Stop offset="0.56" stopColor={ink} stopOpacity={0.04} />
            <Stop offset="0.78" stopColor={ink} stopOpacity={0.68} />
            <Stop offset="1" stopColor={ink} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#edge${id})`} />
        <Rect width="100%" height="100%" fill={`url(#floor${id})`} />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  layer: { ...StyleSheet.absoluteFill, overflow: "hidden" },
  image: { ...StyleSheet.absoluteFill, width: "100%", height: "100%" },
});
