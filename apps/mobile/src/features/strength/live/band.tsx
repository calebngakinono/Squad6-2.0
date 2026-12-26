import { seasonTypeOf } from "@squad-six/shared";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Animated, { Easing, FadeIn, FadeOut, LayoutAnimationConfig, useSharedValue, withDelay, withTiming } from "react-native-reanimated";
import { Icon } from "@/components/icon";
import { T } from "@/components/screen-text";
import type { LocalWorkout } from "@/features/workout/store";
import { DAYBREAK, Sunrise } from "@/features/workout/sunrise";
import { useNow } from "@/features/workout/use-workout";
import { deviceToday } from "@/lib/today";
import { Field, useTheme } from "@/theme/theme";
import { layout, motion, radius, size, space, state } from "@/theme/tokens";
import { showHowTo } from "../actions";
import { MuscleCloseUp } from "../athlete/athlete";
import { holdShare, secondsHeld, secondsToGo, type Hold } from "../hold";
import { exerciseById } from "../library";
import { doneCount, type Plan, type PlanItem } from "../plan";
import { formatRest, restLeft, restShare, spokenRest, type Rest } from "../rest";
import { videoFor } from "../videos";

/** What the picture at the top is about: a rest and its end, a timed set, a pause, everything done, or no exercises yet. */
export type Moment = "rest" | "go" | "hold" | "paused" | "done" | "empty";

type Props = {
  width: number;
  height: number;
  /** How far down the header lies over it. */
  top: number;
  workout: LocalWorkout;
  plan: Plan;
  /** Null while a set is being done: then it shows the exercise. */
  moment: Moment | null;
  item: PlanItem | null;
  /** The timed set that is being done, with the moment "hold". */
  hold: Hold | null;
  /** Said in the foreground: how far the workout is, what a timed set aims for, or a best just set. */
  words: string;
  news?: boolean;
  /** Scrolled up: the figures leave before they reach the header and the phone's own clock. The dock has them then. */
  away: boolean;
};

// The top of a live workout, the same height whatever it shows. During a set it is the exercise: the muscles it trains, and
// a tap away how it is done. Between sets it is the workout as a picture, with the rest counting down in its sky.
export function WorkoutBand(props: Props) {
  const { width, height, top, item, moment } = props;
  return (
    <Field>
      {/* When the workout is finished, its page goes at once. A part still fading out would keep all of it in place. */}
      <LayoutAnimationConfig skipExiting>
        <View style={[styles.band, { height }]}>
          {item ? <Exercise key={item.id} item={item} frame={{ width, height, top }} hidden={moment !== null} /> : null}
          {moment ? (
            <Animated.View entering={FadeIn.duration(motion.duration.reveal)} exiting={FadeOut.duration(motion.duration.reveal)} style={StyleSheet.absoluteFill}>
              <Scene {...props} moment={moment} />
            </Animated.View>
          ) : null}
        </View>
      </LayoutAnimationConfig>
    </Field>
  );
}

function Exercise({ item, frame, hidden }: { item: PlanItem; frame: { width: number; height: number; top: number }; hidden: boolean }) {
  const t = useTheme();
  const video = !!videoFor(item.exerciseId);
  return (
    <Animated.View entering={FadeIn.duration(motion.duration.slow)} style={StyleSheet.absoluteFill}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`How to do ${item.name}${video ? ", with a video" : ""}`}
        accessibilityElementsHidden={hidden}
        importantForAccessibility={hidden ? "no-hide-descendants" : "auto"}
        onPress={() => showHowTo(item, "live")}
        style={StyleSheet.absoluteFill}
      >
        {({ pressed }) => (
          <>
            <MuscleCloseUp muscles={exerciseById(item.exerciseId)?.muscles ?? []} frame={frame} />
            <View style={[styles.watch, { backgroundColor: t.color.board }, pressed && styles.pressed]}>
              <Icon name={video ? "play.fill" : "info.circle"} size={video ? 12 : size.icon.detail} color={t.color.onBoard} />
              <T variant="label" tone="onBoard">
                {video ? "Watch" : "How to"}
              </T>
            </View>
          </>
        )}
      </Pressable>
    </Animated.View>
  );
}

/** The countdown's figures: how large they are on a tall phone, and the room they take in the sky. */
const FIGURE = 94;
const ROOM = 88;
/** Up to where a rest brings the sun. The last of it is for the moment the rest is over. */
const NEARLY = 0.85;
const RISE = 900;
/** What stands in the sky when nothing counts down. */
const SAYS: Partial<Record<Moment, string>> = { go: "Go", paused: "Paused", done: "Done" };

function Scene({ width, height, top, workout, plan, item, hold, moment, words, news, away }: Props & { moment: Moment }) {
  const rest = moment === "rest" ? (workout.rest ?? null) : null;
  const [start] = useState(() => (rest ? NEARLY * restShare(rest, Date.now()) : 0));
  const up = useSharedValue(start);
  useEffect(() => {
    if (!rest) {
      up.set(withTiming(moment === "go" ? 1 : moment === "done" ? DAYBREAK : 0, { duration: RISE, easing: Easing.out(Easing.cubic) }));
      return;
    }
    // One step a second like the figures: a picture that never moves in between costs the battery nothing.
    const now = () => NEARLY * restShare(rest, Date.now());
    up.set(withTiming(now(), { duration: motion.duration.slow }));
    const timer = setInterval(() => up.set(now()), 1000);
    return () => clearInterval(timer);
  }, [moment, rest, up]);

  // While a set is held, the light it earns gets brighter by the second.
  const glow = useSharedValue(0);
  useEffect(() => {
    if (!hold) {
      // Out again for the next one, once the picture shows this one as logged.
      glow.set(withDelay(2 * motion.duration.count, withTiming(0, { duration: 1 })));
      return;
    }
    const now = () => glow.set(holdShare(hold, Date.now()));
    now();
    const timer = setInterval(now, 1000);
    return () => clearInterval(timer);
  }, [hold, glow]);

  const scale = Math.min(1, (height - top) / 183);
  const last = workout.sets.findLast((s) => !s.deleted);
  const doing = moment === "hold" ? plan.items.findIndex((i) => i.id === item?.id) : -1;
  const fresh = doing >= 0 ? doing : moment === "rest" || moment === "go" || moment === "done" ? plan.items.findIndex((i) => i.sets.some((s) => s.doneId === last?.id)) : undefined;
  return (
    <>
      <Sunrise
        width={width}
        height={height}
        top={top}
        figure={ROOM * scale}
        climbs={plan.items.map((i, k) => ({ sets: i.sets.length, done: doneCount(i) + (k === doing ? 1 : 0) }))}
        fresh={fresh}
        glow={glow}
        doing={doing >= 0}
        season={seasonTypeOf(deviceToday(new Date(workout.events[0].at)))}
        up={up}
      />
      {away ? null : (
        <Animated.View entering={FadeIn.duration(motion.duration.fast)} exiting={FadeOut.duration(motion.duration.fast)} style={[styles.figure, { top }]}>
          {rest ? <Countdown rest={rest} scale={scale} /> : hold ? <Timer hold={hold} scale={scale} /> : SAYS[moment] ? <Figure scale={scale}>{SAYS[moment]}</Figure> : null}
        </Animated.View>
      )}
      <T variant="label" tone={news ? "achievement" : "text"} style={styles.words} maxFontSizeMultiplier={1.3} numberOfLines={1}>
        {words}
      </T>
    </>
  );
}

function Countdown({ rest, scale }: { rest: Rest; scale: number }) {
  const left = restLeft(rest, useNow(true, rest.endsAt));
  return (
    <Figure scale={scale} spoken={spokenRest(left)}>
      {formatRest(left)}
    </Figure>
  );
}

/** The seconds until a timed set starts, then how long it is held. */
function Timer({ hold, scale }: { hold: Hold; scale: number }) {
  const now = useNow(true, hold.goAt);
  const toGo = secondsToGo(hold, now);
  const held = secondsHeld(hold, now);
  return (
    <Figure scale={scale} spoken={toGo > 0 ? `Starts in ${toGo}` : `${held} seconds`}>
      {toGo > 0 ? `${toGo}` : formatRest(held)}
    </Figure>
  );
}

function Figure({ children, spoken, scale }: { children: string; spoken?: string; scale: number }) {
  return (
    <T
      variant="timer"
      maxFontSizeMultiplier={1}
      accessibilityRole={spoken ? "timer" : undefined}
      accessibilityLabel={spoken}
      style={[styles.capitals, { fontSize: FIGURE * scale, lineHeight: FIGURE * scale }]}
    >
      {children}
    </T>
  );
}

const styles = StyleSheet.create({
  band: { overflow: "hidden" },
  watch: {
    position: "absolute",
    right: layout.gutter,
    bottom: space.md,
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
    minHeight: size.controlCompact,
    paddingHorizontal: space.md,
    borderRadius: radius.pill,
  },
  pressed: { opacity: state.pressedOpacity },
  figure: { position: "absolute", left: layout.gutter - 1 },
  capitals: { textTransform: "uppercase" },
  words: { position: "absolute", left: layout.gutter, right: layout.gutter, bottom: space.sm },
});
