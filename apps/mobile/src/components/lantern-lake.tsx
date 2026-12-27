import type { SeasonType } from "@squad-six/shared";
import type { ReactNode } from "react";
import { StyleSheet, useWindowDimensions, View, type LayoutChangeEvent } from "react-native";
import Animated, { Easing, useAnimatedStyle } from "react-native-reanimated";
import Svg, { ClipPath, G, Path, Rect } from "react-native-svg";
import { useOnce } from "@/lib/use-once";
import { lakes, lamp, lanterns } from "@/theme/print-files";
import { Field } from "@/theme/theme";
import { motion, palette, space } from "@/theme/tokens";
import { FEET, HALF, lakeOf } from "./lantern-line";
import { Piece, Sky, type Ink } from "./scenery";
import { T } from "./screen-text";

/** Trained today, not yet, or a place that nobody has taken. In an invitation the first of those asks "You?", and once you have
 * asked to join, your own lantern hangs there. */
export type Lamp = "lit" | "out" | "open" | "you" | "asked";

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
              <Piece of={lanterns.stars} ink={night.ink} y={header - space.xxl} k={k} />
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
              return <Piece key={i} of={lanterns[part]} ink={night.ink} x={x - HALF[part] * k} y={y} k={k} />;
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
            <Piece of={lanterns.bank} ink={night.ink} k={k} />
          </Svg>
        </View>
        <View onLayout={onWords} style={{ marginTop: bank + space.xs }}>
          {children}
        </View>
      </View>
    </Field>
  );
}

/** The mountains, the far shore and the water. */
function Land({ ink, width, shore, k }: { ink: Ink; width: number; shore: number; k: number }) {
  const top = Math.floor(shore - FEET.range * k);
  // Down to where the near shore covers it.
  const height = Math.ceil((FEET.range + 65) * k);
  return (
    <Svg width={width} height={height} viewBox={`0 ${top} ${width} ${height}`} style={[styles.part, { top }]}>
      <Piece of={lanterns.range} ink={ink} y={shore - FEET.range * k} k={k} />
      <Rect y={shore} width={width} height={height} fill={ink.water} />
      <Piece of={lanterns.woods} ink={ink} y={shore - FEET.woods * k} k={k} />
      <Piece of={lanterns.water} ink={ink} y={shore} k={k} />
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
        <Piece of={lanterns[part]} ink={ink} k={k} />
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
          <Piece of={lanterns.lantern} ink={{ ...lamp, cord }} k={k} />
        </Svg>
      </Animated.View>
      <Animated.View style={[styles.part, { left: x - HALF.shine * k, top: shore }, glow]}>
        <Svg width={2 * HALF.shine * k} height={46 * k}>
          <Piece of={lanterns.shine} ink={lamp} k={k} />
        </Svg>
      </Animated.View>
    </>
  );
}

/** Lanterns that hang from the line over a part of a page, one for each. The first `lit` of them burn. */
export function LanternRow({ season, count, lit }: { season: SeasonType; count: number; lit: number }) {
  const { ink } = lakes[season].night;
  return (
    <View style={styles.row} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {Array.from({ length: count }, (_, i) => (
        <Svg key={i} width={2 * HALF.lantern} height={48}>
          <Piece of={lanterns.lantern} ink={i < lit ? { ...lamp, cord: ink.cord } : ink} k={1} />
        </Svg>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", justifyContent: "space-around" },
  lake: { backgroundColor: palette.field.background },
  part: { position: "absolute", top: 0, left: 0 },
  hung: { transformOrigin: "top" },
  // On the board, which hangs a little askew.
  asks: { position: "absolute", left: 0, right: 0, alignItems: "center", justifyContent: "center", transform: [{ rotate: "-2.8deg" }] },
});
