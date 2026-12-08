import { useId, type ReactNode } from "react";
import { Image, StyleSheet, View, type ImageSourcePropType, type StyleProp, type ViewStyle } from "react-native";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import { radius } from "@/theme/tokens";

/** A dark gradient over the lower part of a photo, so white text on it always reads (in light mode too). */
export function Scrim({ from = 0.35, strength = 0.78 }: { from?: number; strength?: number }) {
  const id = useId().replace(/:/g, "");
  return (
    <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" pointerEvents="none">
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <Stop offset={String(from)} stopColor="#000000" stopOpacity="0" />
          <Stop offset="1" stopColor="#000000" stopOpacity={String(strength)} />
        </LinearGradient>
      </Defs>
      <Rect width="100%" height="100%" fill={`url(#${id})`} />
    </Svg>
  );
}

type Props = {
  source: ImageSourcePropType;
  /** Width over height. */
  aspectRatio?: number;
  style?: StyleProp<ViewStyle>;
  /** Text laid over the bottom of the photo (on a scrim). */
  children?: ReactNode;
  /** What it shows, for VoiceOver; omit for a decorative photo. */
  label?: string;
};

/** A rounded photograph, optionally with text on a scrim at the bottom. */
export function Photo({ source, aspectRatio = 3 / 2, style, children, label }: Props) {
  return (
    <View
      style={[styles.frame, { aspectRatio }, style]}
      accessible={!!label}
      accessibilityRole={label ? "image" : undefined}
      accessibilityLabel={label}
      importantForAccessibility={label ? "yes" : "no-hide-descendants"}
    >
      <Image source={source} style={StyleSheet.absoluteFill} resizeMode="cover" accessibilityIgnoresInvertColors />
      {children ? (
        <>
          <Scrim />
          <View style={styles.overlay}>{children}</View>
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { borderRadius: radius.tile, borderCurve: "continuous", overflow: "hidden", backgroundColor: "#121211" },
  overlay: { position: "absolute", left: 0, right: 0, bottom: 0, padding: 16, gap: 2 },
});
