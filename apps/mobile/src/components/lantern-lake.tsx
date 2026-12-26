import type { SeasonType } from "@squad-six/shared";
import { useEffect, useEffectEvent, useId, type ReactNode } from "react";
import { StyleSheet, useWindowDimensions, View, type LayoutChangeEvent } from "react-native";
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from "react-native-reanimated";
import Svg, { ClipPath, Defs, G, LinearGradient, Path, Rect, Stop } from "react-native-svg";
import { lakes, lamp, lanterns } from "@/theme/print-files";
import type { Layer } from "@/theme/prints";
import { Field } from "@/theme/theme";
import { motion, palette, space } from "@/theme/tokens";
import { FEET, HALF, lakeOf } from "./lantern-line";
import { Shapes } from "./print";
import { T } from "./screen-text";

/** Trained today, not yet, or a place that nobody has taken. In an invitation the first of those asks "You?", and once you have
 * asked to join, your own lantern hangs there. */
export type Lamp = "lit" | "out" | "open" | "you" | "asked";

/** The drawings are in tenths of a unit. */
const TENTH = 0.1;
/** Lamps light one after the other, and morning waits for the last of them. */
const EACH = 3 * motion.stagger;
const DAWN = 1600;
/** What was just hung up swings until it has settled. */
const SWING = 1500;

type Props = {
  season: SeasonType;
  /** One for every place, in the order the squad is shown in. Null while that isn't known: only the cord. */
  lamps: readonly Lamp[] | null;
  /** Everybody has trained today: the sun comes up. */
  dawn?: boolean;
  /** How wide it is: the screen, unless it stands on a picture. */
  width?: number;
  /** For a picture: nothing moves, and every lamp is lit from the start. */
  still?: boolean;
  /** How far down a header lies over it. */
  header: number;
  /** Words that stand in its sky, in the upper left corner: no star shows between their letters. */
  sign?: { width: number; height: number };
  /** The words on the near shore. */
  children: ReactNode;
  /** Where they are, for the header over it (components/picture-header). */
  onWords?: (event: LayoutChangeEvent) => void;
};

// The squad's own picture: a line of lanterns over a lake at night, one for every athlete. Training lights yours, and its light
// falls on the water. When everybody has shown up, it is morning. Decorative: the words on it say how many have trained.
export function LanternLake({ season, lamps, dawn = false, width: given, still = false, header, sign, children, onWords }: Props) {
  const screen = useWindowDimensions().width;
  const width = given ?? screen;
  const { k, shore, bank, cord, top, sun, ...at } = lakeOf(lamps?.length ?? 0, { width, header });
  const { night, dawn: morning } = lakes[season];
  const line = lamps?.map((is, i) => ({ is, ...at.lamps[i] })) ?? [];
  const from = Math.floor(top) - space.xxs;
  return (
    <Field>
      <View style={styles.lake}>
        <View style={StyleSheet.absoluteFill} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <Sky stops={night.sky} width={width} height={shore}>
            {sign ? (
              <ClipPath id="stars">
                <Path d={`M${sign.width} 0H${width}V${shore}H0V${sign.height}H${sign.width}Z`} />
              </ClipPath>
            ) : null}
            <G clipPath={sign ? "url(#stars)" : undefined}>
              <Piece part="stars" ink={night.ink} y={header - space.xxl} k={k} />
            </G>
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
              if (is === "you" || is === "asked") return null;
              const part = is === "open" ? "hook" : "lantern";
              return <Piece key={i} part={part} ink={night.ink} x={x - HALF[part] * k} y={y} k={k} />;
            })}
          </Svg>
          {line.map(({ is, x, y }, i) => {
            if (is === "lit") return <Light key={i} turn={i} x={x} y={y} shore={shore} k={k} cord={night.ink.cord} still={still} />;
            if (is === "asked") return <Hung key="asked" part="lantern" x={x} y={y} k={k} ink={night.ink} still={still} />;
            if (is !== "you") return null;
            return (
              <Hung key="you" part="sign" after={i} x={x} y={y} k={k} ink={night.ink} still={still}>
                <View style={[styles.asks, { top: 26 * k, height: 19 * k }]}>
                  <T variant="workoutTitle" tone="onAccent" maxFontSizeMultiplier={1} style={{ fontSize: 18 * k, lineHeight: 21 * k }}>
                    You?
                  </T>
                </View>
              </Hung>
            );
          })}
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

type HungProps = { part: "lantern" | "sign"; after?: number; x: number; y: number; k: number; ink: Ink; still: boolean; children?: ReactNode };

/** What was hung up just now, after so many lamps have lit: it swings around its hook, less and less. */
function Hung({ part, after = 0, x, y, k, ink, still, children }: HungProps) {
  const time = useOnce(after * EACH, SWING, { still, easing: Easing.linear });
  const swing = useAnimatedStyle(() => {
    const t = time.get();
    return { opacity: Math.min(1, t * 10), transform: [{ rotate: `${12 * Math.cos(5 * Math.PI * t) * (1 - t) ** 2}deg` }] };
  });
  const wide = 2 * HALF[part] * k;
  return (
    <Animated.View style={[styles.part, styles.hung, { left: x - wide / 2, top: y, width: wide }, swing]}>
      <Svg width={wide} height={48 * k}>
        <Piece part={part} ink={ink} k={k} />
      </Svg>
      {children}
    </Animated.View>
  );
}

type LightProps = { turn: number; x: number; y: number; shore: number; k: number; cord: string; still: boolean };

/** One lamp that is lit, and what it puts on the water. */
function Light({ turn, x, y, shore, k, cord, still }: LightProps) {
  const on = useOnce(turn * EACH, motion.duration.count, { still });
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

/** From 0 to 1, once, when this first shows. There at once on a picture, and for someone who asked for less motion. */
function useOnce(delay: number, duration: number, { still = false, easing = Easing.out(Easing.quad) } = {}) {
  const calm = useReducedMotion() || still;
  const value = useSharedValue(calm ? 1 : 0);
  // Only the first time: a squad that grows doesn't light its lamps again.
  const start = useEffectEvent(() => {
    if (!calm) value.set(withDelay(delay, withTiming(1, { duration, easing })));
  });
  useEffect(() => start(), []);
  return value;
}

const styles = StyleSheet.create({
  lake: { backgroundColor: palette.field.background },
  part: { position: "absolute", top: 0, left: 0 },
  hung: { transformOrigin: "top" },
  // On the board, which hangs a little askew.
  asks: { position: "absolute", left: 0, right: 0, alignItems: "center", justifyContent: "center", transform: [{ rotate: "-2.8deg" }] },
});
