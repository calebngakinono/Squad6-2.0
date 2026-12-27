import type { SeasonType } from "@squad-six/shared";
import { useEffect, useId, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { Easing, useAnimatedProps, useAnimatedStyle, useSharedValue, withDelay, withTiming, type SharedValue } from "react-native-reanimated";
import Svg, { ClipPath, Defs, G, LinearGradient, Path, Rect, Stop } from "react-native-svg";
import { Shapes } from "@/components/print";
import { daylight, workout } from "@/theme/print-files";
import type { Layer } from "@/theme/prints";
import { motion, space } from "@/theme/tokens";
import { lightPath, rangeOf, type Climb } from "./mountains";

const AnimatedG = Animated.createAnimatedComponent(G);

/** The drawings (design/assets/prints/workout.mjs) are in tenths of a unit, and the wide ones are 400 units across. */
const TENTH = 0.1;
const WIDE = 400;
/** The ground's drawing: how tall it is, and how far down in it the mountains stand. */
const GROUND = 70;
const FEET = 38;
/** The sun, as shares of the width: how big it is, and where it comes up. */
const RADIUS = 0.078;
const EAST = 0.8;
/** How far below its place the morning sky begins, as a share of the height. */
const BELOW = 0.5;
/** The sun right behind the summits: every set is done, and finishing the workout brings it up. */
export const DAYBREAK = 0.3;

type Part = keyof typeof workout;
const art = (part: Part): Layer[] => workout[part].drawing().art;

type Props = {
  width: number;
  height: number;
  /** Where the sky begins to be free: a header lies over what is above it. */
  top: number;
  /** Room below that for a large figure, before the first summit. */
  figure: number;
  /** One mountain for each. */
  climbs: readonly Climb[];
  /** The mountain whose light just came further down: the picture shows that happen. */
  fresh?: number;
  /** While the set that brings it down is still being done: how bright it is so far, 0 to 1. */
  glow?: SharedValue<number>;
  doing?: boolean;
  season: SeasonType;
  /** The sun: 0 behind the mountains and the sky at night, 1 all the way up. */
  up: SharedValue<number>;
  /** What is lit shines like this metal, in place of the season's morning. */
  metal?: Ink;
};

// The picture a workout draws of itself: a mountain for every exercise, as high as it has sets, with the light as far down
// as sets are logged, and a sun that comes up behind them. It measures a rest, and at the end it celebrates the workout.
// Decorative: whatever stands on it says the same in words, so screen readers skip it.
export function Sunrise({ width, height, top, figure, climbs, fresh, glow, doing, season, up, metal }: Props) {
  const day = daylight[season];
  const scale = width / WIDE;
  const floor = height - (GROUND - FEET) * scale;
  const tall = Math.max(24, floor - top - figure);
  const radius = Math.round(width * RADIUS);
  const high = top + space.sm * scale;
  // From just below the ground, a little faster at first: a range hides it for a while, and most of a rest should see it.
  const sun = useAnimatedStyle(() => ({ transform: [{ translateY: floor + (high - floor) * up.get() ** 0.8 }] }));
  // Its colours come up from behind the mountains, the deep ones first. Mixed with the night in place, blue and gold give mud.
  const morning = useAnimatedStyle(() => ({ opacity: Math.min(1, up.get() * 3), transform: [{ translateY: height * BELOW * (1 - up.get()) }] }));
  // The range only takes the room it needs, so the phone keeps a smaller picture of it in memory.
  const from = Math.floor(floor - tall - space.sm);
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Sky width={width} height={height} stops={daylight.night.sky}>
        <Wide part="stars" ink={daylight.night.ink} width={width} y={0} />
      </Sky>
      <Animated.View style={[styles.morning, morning]}>
        <Sky width={width} height={height * (1 + BELOW)} stops={day.sky.map(([at, color]) => [(at + BELOW) / (1 + BELOW), color] as const)}>
          <Wide part="cloud" ink={day.ink} width={width} y={height * BELOW + top - 90 * scale} />
        </Sky>
      </Animated.View>
      <Animated.View style={[styles.sun, { left: width * EAST - radius, width: 2 * radius, height: 2 * radius, borderRadius: radius, backgroundColor: day.sun }, sun]} />
      <Svg width={width} height={height - from} viewBox={`0 ${from} ${width} ${height - from}`} style={{ position: "absolute", top: from }}>
        <Wide part="hills" ink={daylight.night.ink} width={width} y={floor - 30 * scale} />
        <Range {...{ width, floor, tall, climbs, fresh, glow, doing }} ink={metal ?? day.ink} />
        <Wide part="ground" ink={daylight.night.ink} width={width} y={height - GROUND * scale} />
      </Svg>
    </View>
  );
}

/** In a window of a few points: the sun as shares of its width, larger than in the wide picture, and the ground as one of its height. */
const NEAR = { radius: 0.13, east: 0.75, ground: 0.9 };

type NearProps = Pick<Props, "width" | "height" | "season" | "up"> & { climb: Climb };

// The same from close by, for a list or a bar: the mountain of one exercise, with the sun coming up beside it. Stars, clouds,
// firs and the hills behind would only be dust at this size.
export function SunriseNear({ width, height, climb, season, up }: NearProps) {
  const day = daylight[season];
  const floor = height * NEAR.ground;
  const radius = width * NEAR.radius;
  const sun = useAnimatedStyle(() => ({ transform: [{ translateY: floor + (space.xs - floor) * up.get() ** 0.8 }] }));
  const morning = useAnimatedStyle(() => ({ opacity: Math.min(1, up.get() * 3) }));
  return (
    <View style={{ width, height, overflow: "hidden" }} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Sky width={width} height={height} stops={daylight.night.sky} />
      <Animated.View style={[StyleSheet.absoluteFill, morning]}>
        <Sky width={width} height={height} stops={day.sky} />
      </Animated.View>
      <Animated.View style={[styles.sun, { left: width * NEAR.east - radius, width: 2 * radius, height: 2 * radius, borderRadius: radius, backgroundColor: day.sun }, sun]} />
      <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
        <Range width={width} floor={floor} tall={floor - height * 0.16} climbs={[climb]} ink={day.ink} />
        <Rect y={floor - 0.5} width={width} height={height - floor + 0.5} fill={daylight.night.ink.ground} />
      </Svg>
    </View>
  );
}

/** Its night sky, for a picture of another place. */
export const Stars = ({ width, height }: { width: number; height: number }) => (
  <Svg width={width} height={height}>
    <Wide part="stars" ink={daylight.night.ink} width={width} y={0} />
  </Svg>
);

type Ink = Record<string, string>;

/** A drawing as wide as the picture, with its top at `y`. */
function Wide({ part, ink, width, y }: { part: Part; ink: Ink; width: number; y: number }) {
  return (
    <G transform={`translate(0 ${y}) scale(${(TENTH * width) / WIDE})`}>
      <Shapes art={art(part)} ink={(tone) => ink[tone]} id={part} />
    </G>
  );
}

type SkyProps = { width: number; height: number; stops: readonly (readonly [at: number, color: string])[]; children?: ReactNode };

// Its size is in numbers: react-native-svg keeps the first size of a rectangle in percent, so the sky would stop short of the
// edge when the picture gets wider while it is there (split screen, a phone that unfolds).
function Sky({ width, height, stops, children }: SkyProps) {
  const id = `sky${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  return (
    <Svg width={width} height={height}>
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="0.12" y2="1">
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

type RangeProps = Pick<Props, "width" | "climbs" | "fresh" | "glow" | "doing"> & { floor: number; tall: number; ink: Ink };

function Range({ width, floor, tall, climbs, fresh, glow, doing, ink }: RangeProps) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  return rangeOf(climbs, { width, floor, tall }).map((m) => {
    const drawing = art(`mountain_${m.shape + 1}` as Part);
    const before = m.index === fresh ? Math.max(0, m.light - 1 / climbs[m.index].sets) : m.light;
    const lit = (to: number) => <Lit art={drawing} ink={ink} to={to} id={`${id}${m.index}${to === m.light ? "b" : "a"}`} />;
    return (
      <G key={m.index} transform={`translate(${m.x} ${m.y}) scale(${m.scaleX} ${m.scaleY})`}>
        {before < 1 ? (
          <G transform={`scale(${TENTH})`}>
            <Shapes art={drawing} ink={(tone) => daylight.night.ink[tone]} id={`${id}${m.index}n`} />
          </G>
        ) : null}
        {before > 0 ? lit(before) : null}
        {/* Over all of what was lit before: an edge between the two would show as a hair of the darker inks. */}
        {before < m.light ? (
          <Dawning key={m.light} {...{ glow, doing }}>
            {lit(m.light)}
          </Dawning>
        ) : null}
      </G>
    );
  });
}

/** The part of a mountain the light has reached. */
export function Lit({ art: drawing, ink, to, id }: { art: Layer[]; ink: Ink; to: number; id: string }) {
  return (
    <G>
      <Defs>
        <ClipPath id={id}>
          <Path d={lightPath(to)} />
        </ClipPath>
      </Defs>
      <G clipPath={`url(#${id})`}>
        <G transform={`scale(${TENTH})`}>
          <Shapes art={drawing} ink={(tone) => ink[tone]} id={`${id}s`} />
        </G>
      </G>
    </G>
  );
}

/** What the last set lit: it comes out of the dark just after the picture is there, from as bright as it was already. */
function Dawning({ glow, doing, children }: Pick<Props, "glow" | "doing"> & { children: ReactNode }) {
  const shown = useSharedValue(0);
  useEffect(() => {
    if (!doing) shown.set(withDelay(motion.duration.reveal, withTiming(1, { duration: motion.duration.count, easing: Easing.out(Easing.quad) })));
  }, [doing, shown]);
  const props = useAnimatedProps(() => ({ opacity: Math.max(shown.get(), glow?.get() ?? 0) }));
  return <AnimatedG animatedProps={props}>{children}</AnimatedG>;
}

const styles = StyleSheet.create({
  morning: { position: "absolute", left: 0, right: 0, bottom: 0 },
  sun: { position: "absolute", top: 0 },
});
