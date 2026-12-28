import { spoken, workoutOutcome, type MyWorkout } from "@squad-six/shared";
import { router } from "expo-router";
import { Pressable, StyleSheet, useWindowDimensions, View } from "react-native";
import { Icon } from "@/components/icon";
import { T } from "@/components/screen-text";
import type { PastWorkout } from "@/features/strength/history";
import { useTheme } from "@/theme/theme";
import { size, space, state } from "@/theme/tokens";
import { workoutDetail, workoutName } from "./log";
import { outcomeWord } from "./view";

type Props = {
  workout: MyWorkout;
  /** What was lifted in it, if anything. */
  lifted?: PastWorkout;
  /** How many exercises reached a new best in it. */
  bests?: number;
  miles: boolean;
  /** When points began here. Null when they haven't, undefined until it is known. */
  scoringFrom: string | null | undefined;
  /** Under the day's number: its weekday where a month is said already, or its month. Nothing for the same day again. */
  date: "weekday" | "month" | null;
  divider?: boolean;
};

/** Room for "Wed" and two figures, so the names after it line up. */
const DATE = 34;

const dateOf = (iso: string) => new Date(`${iso}T12:00:00`);

// One finished workout in a list: the day, what it was, and what it earned. Opens it.
export function WorkoutRow({ workout: w, lifted, bests = 0, miles, scoringFrom, date, divider = true }: Props) {
  const t = useTheme();
  const { fontScale } = useWindowDimensions();
  const day = dateOf(w.local_date);
  const name = workoutName(w, lifted);
  const detail = workoutDetail(w, { miles, lifted });
  const news = bests > 0 ? `${bests} new ${bests === 1 ? "best" : "bests"}` : null;
  const outcome = scoringFrom === undefined ? null : workoutOutcome({ state: w.state, startedAt: w.started_at, endedAt: w.ended_at, score: w.workout_scores, scoringFrom, now: new Date() });
  // From before points were awarded: nothing to say about points on every single row.
  const word = outcome && outcome.kind !== "not_scored" ? outcomeWord(outcome.kind, outcome.points) : null;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[name, day.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" }), spoken(detail), news, word].filter(Boolean).join(". ")}
      accessibilityHint="Opens this workout"
      onPress={() => router.push({ pathname: "/past-workout/[id]", params: { id: w.id } })}
      style={({ pressed }) => [styles.row, divider && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: t.color.border }, pressed && styles.pressed]}
    >
      <View style={{ minWidth: Math.round(DATE * fontScale) }}>
        {date ? (
          <>
            <T variant="metric" numeric>
              {day.getDate()}
            </T>
            <T variant="caption" tone="textMuted">
              {day.toLocaleDateString("en-US", date === "weekday" ? { weekday: "short" } : { month: "short" })}
            </T>
          </>
        ) : null}
      </View>
      <View style={styles.words}>
        <T variant="headline">{name}</T>
        <T variant="small" tone="textMuted">
          {detail}
        </T>
        {news ? (
          <T variant="small" tone="achievement">
            {news}
          </T>
        ) : null}
      </View>
      {outcome?.kind === "counted" ? (
        <View style={styles.points}>
          <T variant="metric" numeric>
            {outcome.points}
          </T>
          <T variant="caption" tone="textMuted">
            pts
          </T>
        </View>
      ) : word ? (
        <T variant="small" tone="textMuted">
          {word}
        </T>
      ) : null}
      <Icon name="chevron.right" size={size.icon.detail - 2} color={t.color.textMuted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: space.inset, minHeight: size.row, paddingVertical: space.inset },
  words: { flex: 1, gap: space.xxs },
  points: { flexDirection: "row", alignItems: "baseline", gap: space.xs },
  pressed: { opacity: state.pressedOpacity },
});
