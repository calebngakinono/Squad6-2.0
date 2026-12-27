import type { SeasonType } from "@squad-six/shared";
import { StyleSheet, View, type StyleProp, type TextStyle } from "react-native";
import Animated, { useAnimatedStyle, type SharedValue } from "react-native-reanimated";
import Svg, { G } from "react-native-svg";
import { Metal, type Cup } from "@/components/cup-stand";
import { Shapes } from "@/components/print";
import { Piece, Sky, type Ink } from "@/components/scenery";
import { T } from "@/components/screen-text";
import { daylight, season as drawn, seasons, workout } from "@/theme/print-files";
import { borderWidth, layout, space } from "@/theme/tokens";
import { acrossOf, cupIn, rangeOf, type Range } from "./range";
import type { Calendar } from "./view";

/** The drawings are in tenths of a unit, and the season's are 400 units across. */
const TENTH = 0.1;
const WIDE = 400;
/** A land: how far down in it the mountains have their feet, and how tall it is. What hangs into a sky is this tall at most. */
const FEET = 44;
const LAND = 130;
const HANGING = 200;
/** The sky goes on behind the mountains' feet, and what comes up out of the ground is cut off in it. */
const UNDER = 4;
const GROUND = 40;
/** On a page the sky comes out of its ground, over this much of its height. */
const DUSK = 0.16;

type Props = {
  season: SeasonType;
  /** How high each week is, in percent of the best, from the season's first one on, and how many weeks it has. */
  heights: readonly number[];
  all: number;
  width: number;
  /** Where the mountains have their feet, and how much free sky there is over that. */
  feet: number;
  room: number;
  /** How far over the top of this the sky begins, and what hangs into it. */
  sky?: number;
  hanging?: number;
  /** The page it stands on, which it runs into. A picture that goes out has the season's own ground. */
  page?: string;
  /** The best cup that was won in it. */
  cup?: { name: Cup; ink: Ink } | null;
  /** How far the mountains and the sun are up, 0 to 1. */
  up: SharedValue<number>;
};

// A season as one place (design/assets/prints/season.mjs): a mountain for every week somebody trained in it, as high as the week's
// workouts, and the sun behind the best one. What is still to come is open land. Decorative: the page says the same in words.
export function SeasonRange({ season, heights, all, width, feet, room, sky = 0, hanging = 0, page, cup, up }: Props) {
  const k = width / WIDE;
  const own = seasons[season];
  const range = rangeOf(heights, all, { width, feet, room });
  const stops = page ? [[0, page] as const, ...own.sky.map(([at, color]) => [DUSK + (1 - DUSK) * at, color] as const)] : own.sky;
  const won = useAnimatedStyle(() => ({ opacity: eased((up.get() - 0.7) / 0.3) }));
  const place = cup && range ? cupIn({ width, feet, room }, range.sun.x) : null;
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View style={[styles.behind, { top: -sky, height: sky + feet + GROUND * k }]}>
        <Sky stops={stops} width={width} height={sky + feet + UNDER * k}>
          <Piece of={drawn.streaks} ink={daylight[season].ink} y={sky + hanging} k={k} />
          {season === "winter" ? <Piece of={drawn.winter_sky} y={sky + hanging} k={k} /> : null}
        </Sky>
        {range ? <Rising {...range} season={season} width={width} feet={feet} sky={sky} up={up} /> : null}
      </View>
      <Svg width={width} height={LAND * k} style={[styles.part, { left: 0, top: feet - FEET * k }]}>
        <Piece of={drawn[season]} ink={{ ground: page ?? own.ground }} k={k} />
      </Svg>
      {cup && place ? (
        <Animated.View style={[styles.part, { left: place.left, top: place.top, width: place.width, height: place.height }, won]}>
          <View style={[StyleSheet.absoluteFill, place.mirrored && styles.mirrored]}>
            <Metal of={cup.name} ink={cup.ink} k={place.width / 120} />
          </View>
        </Animated.View>
      ) : null}
      {season === "winter" ? null : (
        <Svg width={width} height={HANGING * k} style={[styles.part, { left: 0, top: hanging }]}>
          <Piece of={drawn[`${season}_sky`]} k={k} />
        </Svg>
      )}
    </View>
  );
}

type RisingProps = Range & Pick<Props, "season" | "width" | "feet" | "up"> & { sky: number };

// The mountains, and later the sun behind them. On their own, because their way up has to be known when they first appear: else
// they stand there finished for a moment, and only then begin.
function Rising({ mountains, sun, season, width, feet, sky, up }: RisingProps) {
  const k = width / WIDE;
  const { ink } = daylight[season];
  // The range takes only the room it needs, so the phone keeps a smaller picture of it in memory.
  const from = Math.floor(Math.min(...mountains.map((m) => m.y)) - space.sm);
  const high = feet - from + GROUND * k;
  const low = feet - sun.y + sun.r + UNDER * k;
  const range = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - eased(up.get() / 0.7)) * high }] }));
  const rise = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - eased((up.get() - 0.25) / 0.75)) * low }] }));
  return (
    <>
      <Animated.View
        style={[styles.part, { left: sun.x - sun.r, top: sky + sun.y - sun.r, width: 2 * sun.r, height: 2 * sun.r, borderRadius: sun.r, backgroundColor: seasons[season].sun }, rise]}
      />
      <Animated.View style={[styles.part, { left: 0, top: sky + from }, range]}>
        <Svg width={width} height={feet - from + UNDER * k}>
          {mountains.map((m) => {
            const name = `mountain_${m.shape + 1}` as keyof typeof workout;
            return (
              <G key={m.index} transform={`translate(${m.x} ${m.y - from}) scale(${m.scaleX * TENTH} ${m.scaleY * TENTH})`}>
                <Shapes art={workout[name].drawing().art} ink={(tone) => ink[tone as keyof typeof ink]} id={`${season}${m.index}`} />
              </G>
            );
          })}
        </Svg>
      </Animated.View>
    </>
  );
}

/** Fast at first, then slower and slower. Outside of its time it is 0 or 1. */
function eased(t: number) {
  "worklet";
  return 1 - (1 - Math.min(1, Math.max(0, t))) ** 3;
}

/** The names of its months under it, each in the middle of its own weeks, with a line where the next one begins. */
export function Months({ of, width, top, color, style }: { of: Calendar["months"]; width: number; top: number; color: string; style?: StyleProp<TextStyle> }) {
  const from = of.map(({ at }, i) => (i === 0 ? 0 : acrossOf(width, at)));
  return (
    <View style={[styles.months, { top }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {of.map(({ name }, i) => (
        <View key={name} style={{ width: (from[i + 1] ?? width) - from[i] }}>
          {i > 0 ? <View style={[styles.begins, { backgroundColor: color }]} /> : null}
          <T variant="caption" align="center" maxFontSizeMultiplier={layout.largeText} style={[{ color }, style]}>
            {name}
          </T>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  behind: { position: "absolute", left: 0, right: 0, overflow: "hidden" },
  part: { position: "absolute" },
  mirrored: { transform: [{ scaleX: -1 }] },
  months: { position: "absolute", left: 0, right: 0, flexDirection: "row", opacity: 0.85 },
  begins: { position: "absolute", left: 0, top: "20%", bottom: "20%", width: borderWidth.thin, opacity: 0.55 },
});
