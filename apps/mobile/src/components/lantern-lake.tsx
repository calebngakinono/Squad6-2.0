import type { SeasonType } from "@squad-six/shared";
import { useEffect, useEffectEvent, useId, type ReactNode } from "react";
import { StyleSheet, useWindowDimensions, View, type LayoutChangeEvent } from "react-native";
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from "react-native-reanimated";
import Svg, { Defs, G, LinearGradient, Path, Rect, Stop } from "react-native-svg";
import { lakes, lamp, lanterns } from "@/theme/print-files";
import type { Layer } from "@/theme/prints";
import { Field } from "@/theme/theme";
import { motion, palette, space } from "@/theme/tokens";
import { FEET, HALF, lakeOf } from "./lantern-line";
import { Shapes } from "./print";

/** Trained today, not yet, or a place that nobody has taken. */
export type Lamp = "lit" | "out" | "open";

/** The drawings are in tenths of a unit. */
const TENTH = 0.1;
/** Lamps light one after the other, and morning waits for the last of them. */
const EACH = 3 * motion.stagger;
const DAWN = 1600;

type Props = {
  season: SeasonType;
  /** One for every place, in the order the squad is shown in. Null while that isn't known: only the cord. */
  lamps: readonly Lamp[] | null;
  /** Everybody has trained today: the sun comes up. */
  dawn?: boolean;
  /** How far down a header lies over it. */
  header: number;
  /** The words on the near shore. */
  children: ReactNode;
  /** Where they are, for the header over it (components/picture-header). */
  onWords?: (event: LayoutChangeEvent) => void;
};

// The squad's own picture: a line of lanterns over a lake at night, one for every athlete. Training lights yours, and its light
// falls on the water. When everybody has shown up, it is morning. Decorative: the words on it say how many have trained.
export function LanternLake({ season, lamps, dawn = false, header, children, onWords }: Props) {
  const { width } = useWindowDimensions();
  const { k, shore, bank, cord, top, sun, ...at } = lakeOf(lamps?.length ?? 0, { width, header });
  const { night, dawn: morning } = lakes[season];
  const line = lamps?.map((is, i) => ({ is, ...at.lamps[i] })) ?? [];
  const from = Math.floor(top) - space.xxs;
  return (
    <Field>
      <View style={styles.lake}>
        <View style={StyleSheet.absoluteFill} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <Sky stops={night.sky} width={width} height={shore}>
            <Piece part="stars" ink={night.ink} y={header - space.xxl} k={k} />
          </Sky>
          <Land ink={night.ink} width={width} shore={shore} k={k} />
          {dawn ? (
            <Morning after={line.length} from={shore} sun={{ ...sun, color: morning.sun }} sky={<Sky stops={morning.sky} width={width} height={shore} />}>
              <Land ink={morning.ink} width={width} shore={shore} k={k} />
            </Morning>
          ) : null}
          <Svg width={width} height={shore - from} viewBox={`0 ${from} ${width} ${shore - from}`} style={[styles.part, { top: from }]}>
            <Path d={cord} fill="none" stroke={night.ink.cord} strokeWidth={1.5} />
            {line.map(({ is, x, y }, i) => {
              const part = is === "open" ? "hook" : "lantern";
              return <Piece key={i} part={part} ink={night.ink} x={x - HALF[part] * k} y={y} k={k} />;
            })}
          </Svg>
          {line.map(({ is, x, y }, i) => (is === "lit" ? <Light key={i} turn={i} x={x} y={y} shore={shore} k={k} cord={night.ink.cord} /> : null))}
          <Svg width={width} height={96 * k} style={[styles.part, { top: bank - FEET.bank * k }]}>
            <Piece part="bank" ink={night.ink} k={k} />
          </Svg>
        </View>
        <View onLayout={onWords} style={{ marginTop: bank + space.xs }}>
          {children}
        </View>
      </View>
    </Field>
  );
}

type Ink = Record<string, string>;

/** One drawing, with its upper left corner at (x, y). */
function Piece({ part, ink, x = 0, y = 0, k }: { part: keyof typeof lanterns; ink: Ink; x?: number; y?: number; k: number }) {
  const art: Layer[] = lanterns[part].drawing().art;
  return (
    <G transform={`translate(${x} ${y}) scale(${TENTH * k})`}>
      <Shapes art={art} ink={(tone) => ink[tone]} id={part} />
    </G>
  );
}

type SkyProps = { stops: readonly (readonly [at: number, color: string])[]; width: number; height: number; children?: ReactNode };

// Its size is in numbers: react-native-svg keeps the first size of a rectangle in percent when the page gets wider.
function Sky({ stops, width, height, children }: SkyProps) {
  const id = `sky${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  return (
    <Svg width={width} height={height} style={styles.part}>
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

/** The mountains, the far shore and the water. */
function Land({ ink, width, shore, k }: { ink: Ink; width: number; shore: number; k: number }) {
  const top = Math.floor(shore - FEET.range * k);
  // Down to where the near shore covers it.
  const height = Math.ceil((FEET.range + 65) * k);
  return (
    <Svg width={width} height={height} viewBox={`0 ${top} ${width} ${height}`} style={[styles.part, { top }]}>
      <Piece part="range" ink={ink} y={shore - FEET.range * k} k={k} />
      <Rect y={shore} width={width} height={height} fill={ink.water} />
      <Piece part="woods" ink={ink} y={shore - FEET.woods * k} k={k} />
      <Piece part="water" ink={ink} y={shore} k={k} />
    </Svg>
  );
}

type MorningProps = { after: number; from: number; sun: { x: number; y: number; r: number; color: string }; sky: ReactNode; children: ReactNode };

/** The same place at sunrise: it takes over from the night once every lamp is lit, and the sun comes up from behind it. */
function Morning({ after, from, sun: { x, y, r, color }, sky, children }: MorningProps) {
  const up = useOnce(after * EACH + motion.duration.count, DAWN);
  const light = useAnimatedStyle(() => ({ opacity: Math.min(1, up.get() * 1.6) }));
  const rise = useAnimatedStyle(() => ({ transform: [{ translateY: from - (from - y + r) * up.get() }] }));
  return (
    <Animated.View style={[StyleSheet.absoluteFill, light]}>
      {sky}
      <Animated.View style={[styles.part, { left: x - r, width: 2 * r, height: 2 * r, borderRadius: r, backgroundColor: color }, rise]} />
      {children}
    </Animated.View>
  );
}

type LightProps = { turn: number; x: number; y: number; shore: number; k: number; cord: string };

/** One lamp that is lit, and what it puts on the water. */
function Light({ turn, x, y, shore, k, cord }: LightProps) {
  const on = useOnce(turn * EACH, motion.duration.count);
  const glow = useAnimatedStyle(() => ({ opacity: on.get() }));
  return (
    <>
      <Animated.View style={[styles.part, { left: x - HALF.lantern * k, top: y }, glow]}>
        <Svg width={2 * HALF.lantern * k} height={48 * k}>
          <Piece part="lantern" ink={{ ...lamp, cord }} k={k} />
        </Svg>
      </Animated.View>
      <Animated.View style={[styles.part, { left: x - HALF.shine * k, top: shore }, glow]}>
        <Svg width={2 * HALF.shine * k} height={46 * k}>
          <Piece part="shine" ink={lamp} k={k} />
        </Svg>
      </Animated.View>
    </>
  );
}

/** From 0 to 1, once, when this first shows. There at once for someone who asked for less motion. */
function useOnce(delay: number, duration: number) {
  const still = useReducedMotion();
  const value = useSharedValue(still ? 1 : 0);
  // Only the first time: a squad that grows doesn't light its lamps again.
  const start = useEffectEvent(() => {
    if (!still) value.set(withDelay(delay, withTiming(1, { duration, easing: Easing.out(Easing.quad) })));
  });
  useEffect(() => start(), []);
  return value;
}

const styles = StyleSheet.create({
  lake: { backgroundColor: palette.field.background },
  part: { position: "absolute", top: 0, left: 0 },
});
