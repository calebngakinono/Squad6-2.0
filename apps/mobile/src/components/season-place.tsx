import type { SeasonType } from "@squad-six/shared";
import type { ReactNode } from "react";
import { StyleSheet, useWindowDimensions, View, type LayoutChangeEvent } from "react-native";
import Animated, { useAnimatedStyle, type SharedValue } from "react-native-reanimated";
import Svg from "react-native-svg";
import { moon, summit, summits } from "@/theme/print-files";
import { Field } from "@/theme/theme";
import { layout, palette, space } from "@/theme/tokens";
import { Piece, Sky } from "./scenery";
import { SKY, summitOf } from "./summit-line";

/** A season has the sun and a month the moon. Over all time it is always night. */
export type Light = "sun" | "moon" | "stars";

/** The colors of a season's place by day or by night. */
export const inkOf = (season: SeasonType, light: Light) => summits[season][light === "sun" ? "day" : "night"].ink;

type Props = {
  season: SeasonType;
  light: Light;
  /** How far the sun or the moon is up, 0 to 1. */
  up: SharedValue<number>;
  /** How far down a header lies over it. */
  header: number;
  /** The words over it. */
  words: ReactNode;
  onWords?: (event: LayoutChangeEvent) => void;
  /** What stands in front of the land, down to the foot of the picture. */
  ground: ReactNode;
  /** Whoever stands on that, and what is said about them under the picture. */
  children: ReactNode;
};

// The place a season's results are shown in, drawn from edge to edge (design/assets/prints/summit.mjs): its sky, the sun or the
// moon that comes up behind its land, and the ground in front. The top three stand in it, and a month's winners.
export function SeasonPlace({ season, light, up, header, words, onWords, ground, children }: Props) {
  const { width } = useWindowDimensions();
  const { day, night } = summits[season];
  const { sky, ink } = light === "sun" ? day : night;
  const at = summitOf(width);
  return (
    <Field>
      <View style={styles.page}>
        {light === "sun" ? null : (
          <Svg width={width} height={header} style={styles.part}>
            <Piece of={summit.stars} ink={ink} k={at.k} />
          </Svg>
        )}
        <View onLayout={onWords} style={[styles.words, { marginTop: header + space.xs }]}>
          {words}
        </View>
        <View>
          <View style={[styles.part, { width, height: at.base }]} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <Sky stops={sky} width={width} height={SKY + at.base} top={-SKY} />
            <Svg width={width} height={at.base} style={styles.part}>
              {light === "sun" ? null : <Piece of={summit.stars} ink={ink} k={at.k} />}
              {light === "moon" ? null : <Piece of={summit.streaks} ink={ink} k={at.k} />}
            </Svg>
            {light === "stars" ? null : (
              <View style={styles.within}>
                <Disc light={light} color={light === "sun" ? day.sun : moon.disc} {...at.sun} from={at.base} up={up} />
              </View>
            )}
            <Svg width={width} height={at.base} style={styles.part}>
              <Piece of={summit[season]} ink={ink} k={at.k} />
            </Svg>
            <View style={styles.within}>{ground}</View>
          </View>
          {children}
        </View>
      </View>
    </Field>
  );
}

type DiscProps = { light: Light; color: string; x: number; y: number; r: number; from: number; up: SharedValue<number> };

/** The sun or the moon. It comes up from behind the land. */
function Disc({ light, color, x, y, r, from, up }: DiscProps) {
  const rise = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - up.get()) * (from - y + r) }] }));
  return (
    <Animated.View style={[styles.part, { left: x - r, top: y - r, width: 2 * r, height: 2 * r, borderRadius: r, backgroundColor: color }, rise]}>
      {light === "moon" ? (
        <Svg width={2 * r} height={2 * r}>
          <Piece of={summit.face} ink={moon} k={r / 40} />
        </Svg>
      ) : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  page: { backgroundColor: palette.field.background },
  part: { position: "absolute", top: 0, left: 0 },
  // Over the sky, which begins behind them.
  words: { zIndex: 1, paddingHorizontal: layout.gutter },
  // What comes up out of the ground doesn't show below it.
  within: { ...StyleSheet.absoluteFill, overflow: "hidden" },
});
