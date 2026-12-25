import type { SeasonType } from "@squad-six/shared";
import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { Easing, FadeIn, FadeOut, LayoutAnimationConfig, ReduceMotion, useReducedMotion, useSharedValue, withTiming } from "react-native-reanimated";
import { scheduleOnRN, scheduleOnUI } from "react-native-worklets";
import { useCountUp } from "@/components/count-up";
import { T } from "@/components/screen-text";
import { Field } from "@/theme/theme";
import { layout, motion, space } from "@/theme/tokens";
import type { Climb } from "../mountains";
import { DAYBREAK, Sunrise } from "../sunrise";

/** The figure in the sky, and the room it takes before the first summit, in a picture this tall below the header. */
const FIGURE = 132;
const ROOM = 146;
export const DAWN = 316;
/** Of the ground this much is left out: nothing stands on it here, unlike during the workout. */
const CUT = 16;
const RISE = 1700;
/** One takes the place of the other. Nothing moves, so it stays like this under Reduce Motion: both at once would be unreadable. */
const COMES = FadeIn.delay(motion.duration.fast).duration(motion.duration.fast).reduceMotion(ReduceMotion.Never);
const GOES = FadeOut.duration(motion.duration.fast).reduceMotion(ReduceMotion.Never);
/** How long "Done" stands at least before the points take its place. */
const SAID = 800;

/** Calls back once what was rendered is on screen. The first frame of a new page is a long one, and what is timed from before it jumps ahead. */
function whenDrawn(then: () => void) {
  scheduleOnUI(() => {
    "worklet";
    requestAnimationFrame(() => requestAnimationFrame(() => scheduleOnRN(then)));
  });
}

type Step = "wait" | "sun" | "points" | "page";

/**
 * The opening of a workout that was finished just now, one thing after another: the sun, then what it earned, then the rest
 * of the page. Opened later, everything is there at once.
 */
export function useOpening(fresh: boolean): { moves: boolean; step: Step } {
  const still = useReducedMotion();
  const moves = fresh && !still;
  const [step, setStep] = useState<Step>(moves ? "wait" : "page");
  useEffect(() => {
    if (step === "wait") whenDrawn(() => setStep("sun"));
    if (step === "wait" || step === "page") return;
    const timer = step === "sun" ? setTimeout(() => setStep("points"), SAID) : setTimeout(() => setStep("page"), RISE - SAID);
    return () => clearTimeout(timer);
  }, [step]);
  return { moves, step };
}

type Props = {
  width: number;
  height: number;
  /** How far down the header lies over it. */
  top: number;
  climbs: readonly Climb[];
  season: SeasonType;
  /** What it earned, once the server has counted it. */
  points: number | null;
  /** Finished just now: the sun comes up, and the points count up. Otherwise the picture is there as it ended. */
  opening: ReturnType<typeof useOpening>;
  /** The workout wasn't kept, so there is nothing to celebrate: it stays night. */
  dark?: boolean;
  /** Scrolled up: the figure leaves before it reaches the header and the phone's own clock. */
  away: boolean;
};

// A finished workout as its own picture: the range it lit, and the sun coming up over it. Its sky says that it is done, and
// then what it earned.
export function Dawn({ width, height, top, climbs, season, points, opening: { moves, step }, dark = false, away }: Props) {
  const drawn = step !== "wait";
  const up = useSharedValue(moves ? DAYBREAK : dark ? 0 : 1);
  useEffect(() => {
    if (drawn) up.set(withTiming(dark ? 0 : 1, { duration: RISE, easing: Easing.out(Easing.cubic) }));
  }, [drawn, dark, up]);
  const scale = Math.min(1, (height - top) / DAWN);
  const large = { fontSize: FIGURE * scale, lineHeight: FIGURE * scale };
  return (
    <Field>
      <View style={{ height, overflow: "hidden" }}>
        <Sunrise {...{ width, top, climbs, season, up }} height={height + CUT} figure={ROOM * scale} />
        {/* What the page opens with is there at once: "Done" stood in the sky of the live workout already. */}
        <LayoutAnimationConfig skipEntering>
          {away || dark ? null : (
            <Animated.View key={points === null ? "done" : "points"} entering={COMES} exiting={GOES} style={[styles.figure, { top }]}>
              {points === null ? (
                <T variant="timer" maxFontSizeMultiplier={1} style={[styles.capitals, large]}>
                  Done
                </T>
              ) : (
                <View style={styles.earned} accessible accessibilityLabel={`${points.toLocaleString("en-US")} ${points === 1 ? "point" : "points"}`}>
                  {moves ? <Counted points={points} style={large} /> : <Figure style={large}>{points.toLocaleString("en-US")}</Figure>}
                  <T variant="sign" maxFontSizeMultiplier={1}>
                    {points === 1 ? "point" : "points"}
                  </T>
                </View>
              )}
            </Animated.View>
          )}
        </LayoutAnimationConfig>
      </View>
    </Field>
  );
}

type FigureStyle = { fontSize: number; lineHeight: number };

/** Counts from when it can be seen until the sun stands. */
const COUNT = { after: motion.duration.fast, duration: RISE - SAID - motion.duration.fast };

function Counted({ points, style }: { points: number; style: FigureStyle }) {
  return <Figure style={style}>{useCountUp(points.toLocaleString("en-US"), COUNT)}</Figure>;
}

const Figure = ({ children, style }: { children: string; style: FigureStyle }) => (
  <T variant="timer" numeric maxFontSizeMultiplier={1} style={style}>
    {children}
  </T>
);

const styles = StyleSheet.create({
  figure: { position: "absolute", left: layout.gutter - 1 },
  capitals: { textTransform: "uppercase" },
  earned: { flexDirection: "row", alignItems: "baseline", gap: space.inset },
});
