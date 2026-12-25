import { useEffect } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Animated, { Easing, useAnimatedProps, useSharedValue, withDelay, withTiming } from "react-native-reanimated";
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from "react-native-svg";
import { haptic } from "@/lib/haptics";
import { useTheme } from "@/theme/theme";
import { motion, radius } from "@/theme/tokens";
import type { Muscle } from "../library";
import { ATHLETE_BOX, ATHLETE_PARTS, ATHLETE_REST } from "./paths";
import { closeUpBelow, closeUpFor, cropFor, litParts, workedBy, type AthletePart, type Effort, type LitParts, type Worked } from "./worked";

const AnimatedPath = Animated.createAnimatedComponent(Path);
const PARTS = Object.entries(ATHLETE_PARTS) as [AthletePart, string][];
/** The parts lit this much (none: the dark ones) as one shape: a list of pictures draws a few shapes, not one per muscle. */
const shapeOf = (lit: LitParts, effort?: Effort) => PARTS.filter(([part]) => lit[part] === effort).map(([, d]) => d).join("");
/** Everything at once, with a rim wide enough to close the lines between the parts. */
const WHOLE = ATHLETE_REST + shapeOf({});
const RIM = 14;
const BOX = `0 0 ${ATHLETE_BOX.width} ${ATHLETE_BOX.height}`;
const OPACITY: Record<Effort, number> = { main: 1, also: 0.42 };
const JOINT = 24;

/** How wide the figure is at a height. */
export const athleteWidth = (height: number) => Math.round((height * ATHLETE_BOX.width) / ATHLETE_BOX.height);

type Props = {
  height: number;
  /** The muscles to light up. A change fades from one to the other. */
  worked?: Worked;
  /** In front of a picture: a solid figure, so what is behind it doesn't show between the muscles. */
  solid?: boolean;
  /** Joints to mark instead: a ring on each, filled in amber when picked. */
  joints?: readonly { at: readonly (readonly [number, number])[]; picked: boolean }[];
  /** Tapped at this share of the figure's width and height. The same choice must also be offered in words. */
  onTap?: (at: { x: number; y: number }) => void;
};

// One athlete who shows what a session trains: front on the left, back on the right. A picture of what the words next to
// it already say, so screen readers skip it.
export function Athlete({ height, worked, solid = false, joints, onTap }: Props) {
  const t = useTheme();
  const width = athleteWidth(height);
  const lit: LitParts = worked ? litParts(worked) : {};
  const figure = (
    <Svg width={width} height={height} viewBox={BOX}>
      {solid ? <Path d={WHOLE} fill={t.color.background} stroke={t.color.background} strokeWidth={RIM} strokeLinejoin="round" /> : null}
      <Path d={ATHLETE_REST} fill={restColor(t)} />
      <Path d={shapeOf({})} fill={t.color.track} />
      {worked ? PARTS.map(([part, d], i) => <Light key={part} d={d} color={t.color.accentText} to={lit[part] ? OPACITY[lit[part]] : 0} order={i} />) : null}
      {joints?.flatMap((joint, i) =>
        joint.at.map(([cx, cy]) => (
          <Circle
            key={`${i}:${cx}`}
            cx={cx}
            cy={cy}
            r={JOINT}
            fill={joint.picked ? t.color.warning : t.color.background}
            fillOpacity={joint.picked ? 1 : 0.55}
            stroke={joint.picked ? t.color.warning : t.color.borderStrong}
            strokeWidth={6}
          />
        )),
      )}
    </Svg>
  );
  if (!onTap) {
    return (
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" pointerEvents="none">
        {figure}
      </View>
    );
  }
  return (
    <Pressable
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      onPress={(e) => {
        haptic.select();
        onTap({ x: e.nativeEvent.locationX / width, y: e.nativeEvent.locationY / height });
      }}
    >
      <View pointerEvents="none">{figure}</View>
    </Pressable>
  );
}

/** A small square picture of what one exercise trains: the part of the athlete that does the work. */
export function MusclePicture({ muscles, side }: { muscles: readonly Muscle[]; side: number }) {
  const t = useTheme();
  const crop = cropFor(muscles[0]);
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
      style={[styles.picture, { width: side, height: side, backgroundColor: t.color.surface }]}
    >
      <Svg width={side} height={side} viewBox={`${crop.x} ${crop.y} ${crop.size} ${crop.size}`}>
        <Body muscles={muscles} />
      </Svg>
    </View>
  );
}

type CloseUp = {
  muscles: readonly Muscle[];
  /** Its size, where a header lies over the top of it: the muscles then fit in between that and its foot. */
  frame?: { width: number; height: number; top: number };
};

/** The same across a whole screen, where an exercise's video plays: the picture until it does, or when there is none. */
export function MuscleCloseUp({ muscles, frame }: CloseUp) {
  const t = useTheme();
  const { x, y, width, height } = frame ? closeUpBelow(frame, muscles[0]) : closeUpFor(muscles[0]);
  const ground = t.color.background;
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: t.color.surface }]}>
      <Svg width="100%" height="100%" viewBox={`${x} ${y} ${width} ${height}`} preserveAspectRatio="xMidYMid slice">
        <Defs>
          <LinearGradient id="floor" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0.6" stopColor={ground} stopOpacity={0} />
            <Stop offset="1" stopColor={ground} />
          </LinearGradient>
        </Defs>
        <Body muscles={muscles} />
        <Rect x={x} y={y} width={width} height={height} fill="url(#floor)" />
      </Svg>
    </View>
  );
}

/** The figure standing still, lit for one exercise. */
function Body({ muscles }: { muscles: readonly Muscle[] }) {
  const t = useTheme();
  const lit = litParts(workedBy([{ muscles }]));
  return (
    <>
      <Path d={ATHLETE_REST} fill={restColor(t)} />
      <Path d={shapeOf(lit)} fill={t.color.track} />
      <Path d={shapeOf(lit, "also")} fill={t.color.accentText} fillOpacity={OPACITY.also} />
      <Path d={shapeOf(lit, "main")} fill={t.color.accentText} fillOpacity={OPACITY.main} />
    </>
  );
}

const styles = StyleSheet.create({
  picture: { borderRadius: radius.field, borderCurve: "continuous", overflow: "hidden" },
});

/** One part lighting up or going out. They come on from the shoulders down, a beat apart. */
function Light({ d, color, to, order }: { d: string; color: string; to: number; order: number }) {
  const shown = useSharedValue(0);
  useEffect(() => {
    shown.set(withDelay(to > 0 ? order * STEP : 0, withTiming(to, { duration: motion.duration.slow, easing: Easing.out(Easing.cubic) })));
  }, [order, shown, to]);
  const props = useAnimatedProps(() => ({ fillOpacity: shown.get() }));
  return <AnimatedPath d={d} fill={color} animatedProps={props} />;
}

const STEP = 22;

const restColor = (t: ReturnType<typeof useTheme>) => (t.mode === "light" ? t.color.surfaceSunken : t.color.surfaceRaised);
