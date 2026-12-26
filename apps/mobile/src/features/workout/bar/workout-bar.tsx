import { seasonTypeOf } from "@squad-six/shared";
import { router, useIsFocused } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { T } from "@/components/screen-text";
import { minutesText } from "@/features/history/log";
import { nextLine } from "@/features/strength/lines";
import { useCountdownInSight, useRestPhase, useSun } from "@/features/strength/live/hooks";
import { momentOf, type Moment } from "@/features/strength/live/moment";
import { doneCount, nextSet, type Plan } from "@/features/strength/plan";
import { formatRest, restLeft, spokenLeft } from "@/features/strength/rest";
import { deviceToday } from "@/lib/today";
import { useTheme } from "@/theme/theme";
import { space } from "@/theme/tokens";
import { activityInfo, formatDuration, stateOf } from "../machine";
import { currentPlan, isOpen, liveSeconds, type LocalWorkout } from "../store";
import { SunriseNear } from "../sunrise";
import { useNow, useWorkout } from "../use-workout";
import { barWords } from "./words";

/** The picture at its start: as tall as the bar, and cut off at the angle the light falls in every Squad Six picture. */
const PICTURE = 72;
const CUT = 16;
/** The bar has one height, so its words only grow this much. */
const LARGEST = 1.15;

// The way back to a workout that is going on, above the tab bar of every tab: what is next and the time, or the rest that
// is left. It shows the same mountain and sun as the workout does. The whole bar is one button.
export function WorkoutBar() {
  const { workout } = useWorkout();
  return isOpen(workout) ? <Bar workout={workout} /> : null;
}

function Bar({ workout }: { workout: LocalWorkout }) {
  const t = useTheme();
  // No other screen lies over the tabs.
  const inSight = useIsFocused();
  const [height, setHeight] = useState(0);
  const running = stateOf(workout.events) === "active";
  const { label, sets } = activityInfo(workout.activity);
  const plan = sets ? currentPlan(workout) : null;
  const next = plan && nextSet(plan, workout.current);
  const rest = running ? (workout.rest ?? null) : null;
  const phase = useRestPhase(rest, next ? `${nextLine(next)}.` : "", inSight);
  useCountdownInSight(inSight);
  const moment = plan ? momentOf({ running, plan, next, rest: phase }) : running ? null : "paused";
  const { title, detail } = barWords({ moment, plan, current: workout.current, name: plan?.title ?? label });
  const up = useSun(moment, rest);
  const surface = t.color.surfaceRaised;
  return (
    <Pressable
      testID="workout-bar"
      accessibilityRole="button"
      accessibilityHint="Opens your workout"
      onPress={() => router.push("/workout")}
      onLayout={(e) => setHeight(Math.ceil(e.nativeEvent.layout.height))}
      style={({ pressed }) => [styles.bar, { backgroundColor: pressed ? t.color.surfacePressed : surface }]}
    >
      <View style={styles.picture}>
        {height > 0 ? <SunriseNear width={PICTURE} height={height} climb={climbOf(plan, next?.item.id)} season={seasonTypeOf(deviceToday(new Date(workout.events[0].at)))} up={up} /> : null}
        <Svg width={CUT} height="100%" viewBox="0 0 1 1" preserveAspectRatio="none" style={styles.cut}>
          <Path d="M1 0V1H0Z" fill={surface} />
        </Svg>
      </View>
      <View style={styles.words}>
        <T variant="headline" numberOfLines={1} maxFontSizeMultiplier={LARGEST}>
          {title}
        </T>
        <T variant="caption" tone={moment === "paused" ? "warning" : "textSecondary"} numberOfLines={1} maxFontSizeMultiplier={LARGEST}>
          {detail}
        </T>
      </View>
      <Figure {...{ workout, moment }} />
    </Pressable>
  );
}

/** The mountain in the picture: the exercise to do, or the last one when all are done. */
function climbOf(plan: Plan | null, id: string | undefined) {
  const item = plan?.items.find((i) => i.id === id) ?? plan?.items.at(-1);
  return item ? { sets: item.sets.length, done: doneCount(item) } : { sets: 0, done: 0 };
}

/** What counts at its end. On its own, so the rest of the bar doesn't render every second. */
function Figure({ workout, moment }: { workout: LocalWorkout; moment: Moment | null }) {
  const rest = moment === "rest" ? workout.rest : null;
  const now = useNow(moment !== "paused" && moment !== "go", rest?.endsAt ?? workout.events.at(-1)?.at);
  const seconds = rest ? restLeft(rest, now) : liveSeconds(workout, now);
  return (
    <T
      variant="metric"
      tone={moment === "rest" || moment === "go" ? "accent" : moment === "paused" ? "warning" : "text"}
      numeric
      maxFontSizeMultiplier={LARGEST}
      accessibilityLabel={moment === "go" ? "Go" : rest ? spokenLeft(seconds) : minutesText(Math.floor(seconds / 60))}
    >
      {moment === "go" ? "Go" : rest ? formatRest(seconds) : formatDuration(seconds)}
    </T>
  );
}

const styles = StyleSheet.create({
  bar: { flex: 1, flexDirection: "row", alignItems: "center", gap: space.inset, paddingRight: space.md + space.xs },
  picture: { width: PICTURE, alignSelf: "stretch" },
  cut: { position: "absolute", right: 0, top: 0, bottom: 0 },
  words: { flex: 1 },
});
