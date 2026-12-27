import { StyleSheet } from "react-native";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import { palette } from "@/theme/tokens";

const INK = palette.field.background;

/** A landscape comes out of the page's own ground, so the words over it have it behind them. */
export function Dusk({ width, height, top = 0 }: { width: number; height: number; top?: number }) {
  return (
    <Svg width={width} height={height + 1} style={[styles.dusk, { top: top - 1 }]}>
      <Defs>
        <LinearGradient id="dusk" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={INK} />
          <Stop offset="0.42" stopColor={INK} stopOpacity={0.7} />
          <Stop offset="1" stopColor={INK} stopOpacity={0} />
        </LinearGradient>
      </Defs>
      <Rect width={width} height={height + 1} fill="url(#dusk)" />
    </Svg>
  );
}

const styles = StyleSheet.create({ dusk: { position: "absolute", left: 0 } });
