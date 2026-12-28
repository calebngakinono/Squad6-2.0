import { useId } from "react";
import { StyleSheet } from "react-native";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";

/**
 * A soft edge between a page and something that covers a part of it: what scrolls under it fades away, so no line of text is
 * cut in half. Fills its parent, which has to be a view of its own: a width in percent would leave out a side padding.
 */
export function Fade({ color, solid }: { color: string; /** The side that hides everything. */ solid: "top" | "bottom" }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  return (
    <Svg width="100%" height="100%" viewBox="0 0 1 1" preserveAspectRatio="none" style={StyleSheet.absoluteFill}>
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={color} stopOpacity={solid === "top" ? 1 : 0} />
          <Stop offset="1" stopColor={color} stopOpacity={solid === "top" ? 0 : 1} />
        </LinearGradient>
      </Defs>
      <Rect width={1} height={1} fill={`url(#${id})`} />
    </Svg>
  );
}
