import { useId, type ReactNode } from "react";
import { StyleSheet } from "react-native";
import Svg, { Defs, G, LinearGradient, Rect, Stop } from "react-native-svg";
import type { Layer } from "@/theme/prints";
import { Shapes } from "./print";

// What the larger pictures are put together from, so that their parts can move: a sky, and drawings that get their inks here
// (lantern-lake.tsx, summit.tsx, cup-stand.tsx).

/** A color for every tone of a drawing. */
export type Ink = Record<string, string>;

/** The drawings are in tenths of a unit. */
const TENTH = 0.1;

type PieceProps = { of: { drawing: () => { art: Layer[] } }; ink?: Ink; x?: number; y?: number; k: number };

/** One drawing, with its upper left corner at (x, y). What the inks don't name is a color already. */
export function Piece({ of, ink = {}, x = 0, y = 0, k }: PieceProps) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  return (
    <G transform={`translate(${x} ${y}) scale(${TENTH * k})`}>
      <Shapes art={of.drawing().art} ink={(tone) => ink[tone] ?? tone} id={id} />
    </G>
  );
}

type SkyProps = { stops: readonly (readonly [at: number, color: string])[]; width: number; height: number; top?: number; children?: ReactNode };

// Its size is in numbers: react-native-svg keeps the first size of a rectangle in percent when the page gets wider.
export function Sky({ stops, width, height, top = 0, children }: SkyProps) {
  const id = `sky${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  return (
    <Svg width={width} height={height} style={[styles.sky, { top }]}>
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="0.1" y2="1">
          {stops.map(([at, color]) => (
            <Stop key={at} offset={at} stopColor={color} />
          ))}
        </LinearGradient>
      </Defs>
      <Rect width={width} height={height} fill={`url(#${id})`} />
      {children}
    </Svg>
  );
}

const styles = StyleSheet.create({ sky: { position: "absolute", left: 0 } });
