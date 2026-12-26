import { useState, type ReactNode } from "react";
import { Image, StyleSheet, useWindowDimensions, View, type LayoutChangeEvent } from "react-native";
import Animated, { Easing, FadeIn, useAnimatedStyle } from "react-native-reanimated";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import { useOnce } from "@/lib/use-once";
import { cups, metals, summit, summits, unlit } from "@/theme/print-files";
import { seasonPrint } from "@/theme/seasons";
import { Field } from "@/theme/theme";
import { layout, motion, palette, space } from "@/theme/tokens";
import { standOf } from "./cup-stand-line";
import { Piece, type Ink } from "./scenery";

export type Cup = keyof typeof cups;

type Props = {
  /** The season whose landscape it is ("2027-winter"). */
  season: string | null;
  /** What stands in its place until it is known. */
  waiting: ReactNode;
  /** The cup on the rock: gold, silver or bronze. Before anybody has won it, it has no metal and stands in the dark. */
  cup: { name: Cup; metal: keyof typeof metals | null } | null;
  /** Whether it stands in the light already. Otherwise the light comes over the first cup. */
  lit?: boolean;
  /** How far down a header lies over it. */
  header: number;
  /** The words over it. */
  words: ReactNode;
  onWords?: (event: LayoutChangeEvent) => void;
  /** Whoever won it, on the same ground. */
  children?: ReactNode;
};

/** The landscape is there first, then the light reaches the cup. */
const LIGHT = { after: 420, for: 1800 };
/** When a cup stands in it, two thirds of the way. */
export const LIT = LIGHT.after + LIGHT.for * 0.66;
/** The edge of the light, upright at 0. */
const SLANT = 32;

// A champion's cup in front of the season it was won in: the approved landscape from edge to edge, and a rock in its foreground
// (design/assets). Decorative: the words say who won what.
export function CupStand({ season, waiting, cup, lit = false, header, words, onWords, children }: Props) {
  const { width } = useWindowDimensions();
  // One that is picked after the first stands in the light already.
  const [first, setFirst] = useState<Cup | null>(null);
  const [changed, setChanged] = useState(false);
  if (cup?.metal && !first) setFirst(cup.name);
  if (cup && first && cup.name !== first && !changed) setChanged(true);
  const print = season ? seasonPrint(season) : null;
  const { k, tall, land, rock, cup: place } = standOf(width, print?.sun ?? 0.7);
  return (
    <Field>
      <View style={styles.page}>
        <View onLayout={onWords} style={[styles.words, { marginTop: header + space.xs }]}>
          {words}
        </View>
        <View style={{ height: tall }}>
          {print ? (
            <Animated.View
              key={print.season}
              entering={FadeIn.duration(motion.duration.reveal)}
              pointerEvents="none"
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              style={StyleSheet.absoluteFill}
            >
              <View style={[styles.land, { top: land.top, height: land.height }]}>
                <Image source={print.source()} style={{ marginLeft: land.left, width: land.width, height: land.height }} accessible={false} accessibilityIgnoresInvertColors />
              </View>
              <Dusk width={width} top={land.top} height={-land.top + 50 * k} />
              <Svg width={width} height={rock.height + 1} style={[styles.part, { top: rock.top }]}>
                <Piece of={summit.stand} ink={summits[print.season].day.ink} k={k} />
              </Svg>
              {cup ? (
                <View key={cup.name} style={[styles.cup, place]}>
                  <Metal of={cup.name} ink={unlit} k={place.width / 120} />
                  {cup.metal ? (
                    <Sunlit width={place.width} height={place.height} still={lit || changed}>
                      <Metal of={cup.name} ink={metals[cup.metal]} k={place.width / 120} />
                    </Sunlit>
                  ) : null}
                </View>
              ) : null}
            </Animated.View>
          ) : (
            waiting
          )}
        </View>
        {children}
      </View>
    </Field>
  );
}

/**
 * The light that runs over the cup, once: from the side the sun is on, and from the rim down. A window as large as the cup in every
 * direction slides over it, and what is in it moves back as far, so the gold stands still.
 */
function Sunlit({ width, height, still: there, children }: { width: number; height: number; still: boolean; children: ReactNode }) {
  const on = useOnce(LIGHT.after, LIGHT.for, { still: there, easing: Easing.linear });
  const side = Math.ceil(Math.hypot(width, height));
  // A quarter of its way is over before it touches a cup.
  const way = side * 0.75;
  const edge = useAnimatedStyle(() => ({ transform: [{ rotate: `${SLANT}deg` }, { translateX: (on.get() - 1) * way }] }));
  const still = useAnimatedStyle(() => ({ transform: [{ translateX: (1 - on.get()) * way }, { rotate: `${-SLANT}deg` }] }));
  const [left, top] = [(side - width) / 2, (side - height) / 2];
  return (
    <Animated.View style={[styles.window, { left: -left, top: -top, width: side, height: side }, edge]}>
      <Animated.View style={[styles.still, { left, top, width, height }, still]}>{children}</Animated.View>
    </Animated.View>
  );
}

const Metal = ({ of, ink, k }: { of: Cup; ink: Ink; k: number }) => (
  <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
    <Piece of={cups[of]} ink={ink} k={k} />
  </Svg>
);

/** The landscape comes out of the page's own ground, so the words over it have it behind them. */
function Dusk({ width, top, height }: { width: number; top: number; height: number }) {
  return (
    <Svg width={width} height={height} style={[styles.part, { top }]}>
      <Defs>
        <LinearGradient id="dusk" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={INK} />
          <Stop offset="0.42" stopColor={INK} stopOpacity={0.7} />
          <Stop offset="1" stopColor={INK} stopOpacity={0} />
        </LinearGradient>
      </Defs>
      <Rect width={width} height={height} fill="url(#dusk)" />
    </Svg>
  );
}

const INK = palette.field.background;

const styles = StyleSheet.create({
  page: { backgroundColor: INK },
  // Over the sky, which begins behind them.
  words: { zIndex: 1, paddingHorizontal: layout.gutter },
  part: { position: "absolute", left: 0 },
  land: { position: "absolute", left: 0, right: 0, overflow: "hidden" },
  window: { position: "absolute", overflow: "hidden" },
  still: { position: "absolute" },
  // Drawn with its light on the left. The sun is on the right in every landscape.
  cup: { position: "absolute", transform: [{ scaleX: -1 }] },
});
