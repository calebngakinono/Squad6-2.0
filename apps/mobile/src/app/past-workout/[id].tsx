import { joinParts, seasonOf, type AttachedEvidence, type MyWorkout, type SocialWorkoutCard, type WorkoutMetric, type WorkoutScore } from "@squad-six/shared";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button } from "@/components/button";
import { Facts, type Fact } from "@/components/facts";
import { IconButton } from "@/components/icon-button";
import { Loading } from "@/components/loading";
import { Notice } from "@/components/notice";
import { PictureStatusBar } from "@/components/picture-status-bar";
import { Screen } from "@/components/screen";
import { T } from "@/components/screen-text";
import { SeasonScene } from "@/components/season-scene";
import { SectionHeader } from "@/components/section-header";
import { splitUnit } from "@/components/stat";
import { loadMyWorkout } from "@/features/history/api";
import { workoutName } from "@/features/history/log";
import { ShareSheet } from "@/features/history/share-sheet";
import { WorkoutPlaceRow } from "@/features/places/workout-place";
import { useUnitSystem } from "@/features/settings/units";
import { previewPlan } from "@/features/strength/actions";
import { Athlete, athleteWidth } from "@/features/strength/athlete/athlete";
import { workedBy, workedLine } from "@/features/strength/athlete/worked";
import { ExerciseLine } from "@/features/strength/exercise-line";
import { repeatPlan, summarize, trainedName, type PastWorkout } from "@/features/strength/history";
import { exerciseByName } from "@/features/strength/library";
import { setsLine } from "@/features/strength/lines";
import { RECORD_LABEL, recordsBySession } from "@/features/strength/records";
import { goalOf } from "@/features/strength/setup";
import { newId, useStrength } from "@/features/strength/store";
import { historyKey } from "@/features/strength/templates";
import { canRecheckHeartRate } from "@/features/workout/evidence/heart-rate";
import { recheckWorkoutHeartRate } from "@/features/workout/evidence/recheck";
import { HeartRateAccessNotice } from "@/features/workout/heart-rate-access";
import { Lane } from "@/features/workout/lanes";
import { formatDuration } from "@/features/workout/machine";
import { OutcomeCard } from "@/features/workout/outcome-card";
import { formatDistance } from "@/features/workout/result-format";
import { fetchEvidence, fetchWorkoutMetrics, fetchWorkoutScore, fetchWorkoutSets } from "@/features/workout/transport";
import { useOutcome } from "@/features/workout/use-outcome";
import { useWorkout } from "@/features/workout/use-workout";
import { loadErrorMessage } from "@/lib/errors";
import { useSession } from "@/lib/session";
import { pictureHeader } from "@/theme/navigation";
import { Field, useTheme } from "@/theme/theme";
import { layout, space } from "@/theme/tokens";

type Loaded = {
  workout: MyWorkout;
  score: WorkoutScore | null;
  metrics: WorkoutMetric[];
  /** The app that recorded it, for an imported workout ("Ladder"). */
  source: string | null;
  /** What was logged in the gym. */
  lifted: PastWorkout | undefined;
  /** The Apple Health record behind it, if any. */
  record: AttachedEvidence | null;
};

const NAV = 44;
/** What can go out as a card: everything but a workout whose result isn't known yet. */
const SHARED = ["counted", "unverified", "not_counted", "in_review", "not_scored"];

/** "53 minutes", "2 h 28 minutes", "2 hours". */
function timeFact(seconds: number): Fact {
  if (seconds < 60) return { value: `${seconds}`, label: seconds === 1 ? "second" : "seconds" };
  const minutes = Math.round(seconds / 60);
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h > 0 && m === 0) return { value: `${h}`, label: h === 1 ? "hour" : "hours" };
  return { value: h > 0 ? `${h} h ${m}` : `${m}`, label: m === 1 ? "minute" : "minutes" };
}

const whenLine = (iso: string) => {
  const at = new Date(iso);
  const year = at.getFullYear() === new Date().getFullYear() ? undefined : "numeric";
  return joinParts(at.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year }), at.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }));
};

// One finished workout, looked back on: what it was and what it came to, what was done in it, how its points add up,
// and what was measured, each with its source. A gym workout can be done again from here.
export default function PastWorkoutScreen() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { width, height, fontScale } = useWindowDimensions();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session } = useSession();
  const strength = useStrength(session!.user.id);
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { health } = useWorkout();
  const result = useOutcome(loaded?.workout ?? null, loaded?.score ?? null);
  // Bumped to load the workout again (after its heart rate was added and it was rescored).
  const [reload, setReload] = useState(0);
  const [recheck, setRecheck] = useState<"idle" | "busy" | "none" | "failed">("idle");
  const [sharing, setSharing] = useState(false);
  // Past the picture, the header stops being see-through and says which workout this is.
  const [past, setPast] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const workout = await loadMyWorkout(id);
        if (!workout) throw new Error("not found");
        const [score, metrics, evidence, sets] = await Promise.all([
          fetchWorkoutScore(id),
          fetchWorkoutMetrics(id),
          fetchEvidence(id).catch(() => []),
          workout.activity === "strength" ? fetchWorkoutSets(id).catch(() => []) : Promise.resolve([]),
        ]);
        const record = evidence.find((e) => e.provider === "healthkit") ?? null;
        if (cancelled) return;
        setLoaded({ workout, score, metrics, source: record?.source_name ?? null, lifted: summarize(sets).workouts[0], record });
        setError(null);
      } catch (e) {
        if (!cancelled) setError(loadErrorMessage("this workout", e));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id, reload]);

  // A watch record that came without heart rate (access was off): read it again now.
  const recheckable = !!loaded?.record && canRecheckHeartRate(loaded.record, loaded.workout.ended_at);
  async function checkHeartRate() {
    if (!loaded?.record) return;
    setRecheck("busy");
    try {
      const r = await recheckWorkoutHeartRate(loaded.workout.id, loaded.record);
      if (r === "added") {
        setRecheck("idle");
        setReload((n) => n + 1);
        void result.refresh();
      } else setRecheck("none");
    } catch {
      setRecheck("failed");
    }
  }

  const workout = loaded?.workout;
  const lifted = loaded?.lifted;
  const { outcome } = result;
  const miles = useUnitSystem() === "us";
  const { unit } = strength;
  const name = workout ? workoutName(workout, lifted) : "";
  const imported = workout?.origin === "imported";
  const recordedBy = loaded?.source ?? "another app";

  // A GPS distance of zero means GPS recorded none (no signal, location off), not that the person covered zero.
  const metric = (which: WorkoutMetric["metric"], sources: WorkoutMetric["source"][]) => loaded?.metrics.find((m) => m.metric === which && m.value > 0 && sources.includes(m.source));
  const gps = metric("distance_m", ["gps"]);
  const distance = gps ?? metric("distance_m", ["healthkit", "health_connect"]);
  const steps = metric("steps", ["pedometer"]);
  const heartRate = metric("avg_heart_rate", ["healthkit", "health_connect"]);
  const energy = metric("active_energy_kcal", ["healthkit", "health_connect"]);
  const measured = loaded
    ? [
        { label: "Time", value: formatDuration(loaded.workout.active_seconds ?? 0), source: imported ? `Recorded by ${recordedBy}` : "Squad Six timer" },
        ...(distance ? [{ label: "Distance", ...splitUnit(formatDistance(distance.value, miles)), source: distance === gps ? "Phone GPS" : "Synced from Apple Health" }] : []),
        ...(steps ? [{ label: "Steps", value: steps.value.toLocaleString("en-US"), source: "Phone step counter" }] : []),
        ...(heartRate ? [{ label: "Average heart rate", value: `${Math.round(heartRate.value)}`, unit: "bpm", source: "Synced from Apple Health" }] : []),
        // Calories are always someone's estimate: say whose.
        ...(energy ? [{ label: "Active energy", value: `${Math.round(energy.value)}`, unit: "kcal", source: `Estimated by ${recordedBy}, synced from Apple Health` }] : []),
      ]
    : [];

  const sets = lifted?.exercises.reduce((n, e) => n + e.sets.length, 0) ?? 0;
  const count = lifted?.exercises.length ?? 0;
  const far = distance ? splitUnit(formatDistance(distance.value, miles)) : null;
  const facts: Fact[] = workout
    ? [
        ...(outcome?.kind === "counted" ? [{ value: outcome.points.toLocaleString("en-US"), label: outcome.points === 1 ? "point" : "points", accent: true }] : []),
        ...(far ? [{ value: far.value, label: miles ? "miles" : "kilometers" }] : []),
        timeFact(workout.active_seconds ?? 0),
        ...(lifted ? [{ value: `${count}`, label: count === 1 ? "exercise" : "exercises" }, { value: `${sets}`, label: sets === 1 ? "set" : "sets" }] : []),
      ]
    : [];
  const worked = workedBy(lifted?.exercises.map((e) => exerciseByName(e.name)) ?? []);
  const records = strength.complete ? recordsBySession(strength.workouts).get(id) : undefined;

  // The card a Social post shows, from what the server stored and decided. Distance only as the phone's own GPS had it.
  const card: SocialWorkoutCard | null =
    workout && outcome && SHARED.includes(outcome.kind)
      ? {
          activity: workout.activity,
          name: workout.activity_name ?? undefined,
          active_minutes: (workout.active_seconds ?? 0) / 60,
          local_date: workout.local_date,
          outcome: outcome.kind === "counted" ? "counted" : outcome.kind === "unverified" ? "unverified" : "other",
          points: outcome.points,
          distance_m: gps?.value,
        }
      : null;
  const cardNote = outcome?.kind === "in_review" ? "In review, no points yet" : outcome?.kind === "unverified" ? undefined : "No points";

  const large = fontScale > layout.largeText;
  const athlete = lifted && !large ? Math.round(Math.min(height * 0.27, 230)) : 0;
  const tall = insets.top + NAV + (athlete ? athlete + 2 * space.md : Math.round(Math.min(height * 0.2, 170)));
  const outcomeCard = workout && outcome && (
    <OutcomeCard
      outcome={outcome}
      score={result.score}
      activity={workout.activity}
      healthConnected={health.connected}
      retry={() => void result.retry()}
      retrying={result.retrying}
      retryFailed={result.retryFailed}
    />
  );

  return (
    <Screen
      header="picture"
      onScroll={(e) => setPast(e.nativeEvent.contentOffset.y > tall - insets.top - NAV)}
      footer={
        lifted ? (
          <Button
            label="Do this workout again"
            accessibilityHint="Opens it as a plan with the same numbers, to change before starting"
            onPress={() =>
              previewPlan({
                plan: { ...repeatPlan(lifted, { level: strength.level, unit, history: strength.history, newId, goal: goalOf(strength.prefs.setup) }), title: trainedName(lifted) ?? "Same again" },
                routineId: null,
              })
            }
          />
        ) : undefined
      }
    >
      <Stack.Screen
        options={{
          ...pictureHeader(t, past),
          title: past ? name : "",
          headerRight: card
            ? () => (
                <Field on={!past}>
                  <IconButton icon="square.and.arrow.up" label="Share this workout" onPress={() => setSharing(true)} />
                </Field>
              )
            : undefined,
        }}
      />
      <PictureStatusBar past={past} />
      <View style={styles.top}>
        <SeasonScene season={workout ? seasonOf(workout.local_date).id : null} tall={tall} header={insets.top + NAV}>
          {workout ? (
            <View style={styles.head}>
              <View style={styles.words}>
                <View style={styles.name}>
                  <T variant={name.length > 17 || width < layout.compactWidth || large ? "workoutCompact" : "workoutTitle"} accessibilityRole="header">
                    {name}
                  </T>
                  <T variant="small" tone="textSecondary">
                    {whenLine(workout.started_at)}
                  </T>
                  {imported ? (
                    <T variant="small" tone="textSecondary">
                      {`From ${recordedBy}, through Apple Health`}
                    </T>
                  ) : null}
                </View>
                <Facts facts={facts} stacked={!!lifted} label={joinParts(...facts.map((f) => `${f.value} ${f.label}`), workedLine(worked))} />
              </View>
              {athlete ? (
                <View style={{ width: athleteWidth(athlete), marginRight: -space.inset }}>
                  <Athlete solid height={athlete} worked={worked} />
                </View>
              ) : null}
            </View>
          ) : null}
        </SeasonScene>
      </View>

      {error ? <Notice message={error} action={{ label: "Try again", onPress: () => setReload((n) => n + 1) }} /> : loaded ? null : <Loading label="Loading workout" />}
      {outcome?.kind === "counted" ? null : outcomeCard}
      {recheckable ? (
        <View style={styles.section}>
          <SectionHeader title="No heart rate came with it" />
          <T tone="textSecondary">Your watch measured it, but Squad Six couldn&apos;t read it. Once heart rate is on in Apple Health, check again and this workout is scored with it.</T>
          <Button
            label="Check heart rate again"
            variant="secondary"
            busy={recheck === "busy"}
            onPress={() => void checkHeartRate()}
            accessibilityHint="Reads this workout's heart rate from Apple Health and rescores it"
          />
          {recheck === "none" ? <HeartRateAccessNotice /> : null}
          {recheck === "failed" ? <Notice message="Couldn't send it. Check your connection and try again." /> : null}
        </View>
      ) : null}

      {lifted ? (
        <View>
          <View style={styles.heading}>
            <SectionHeader title="What you did" subtitle="Entered by you. Weight is never used for points." />
          </View>
          {lifted.exercises.map((e, k) => {
            const exercise = exerciseByName(e.name);
            const record = records?.get(historyKey(e.name));
            return (
              <ExerciseLine
                key={e.name}
                name={exercise?.name ?? e.name}
                exercise={exercise}
                detail={setsLine(e.sets, unit)}
                note={record && RECORD_LABEL[record]}
                news
                icon="chevron.right"
                hint="Opens this exercise"
                onPress={() => router.push({ pathname: "/exercise", params: exercise ? { id: exercise.id } : { name: e.name } })}
                divider={k < count - 1}
              />
            );
          })}
        </View>
      ) : null}

      {outcome?.kind === "counted" ? outcomeCard : null}

      {measured.length > 0 ? (
        <View>
          <SectionHeader title="What was measured" />
          {measured.map((m, k) => (
            <Lane key={m.label} {...m} last={k === measured.length - 1} />
          ))}
        </View>
      ) : null}
      {workout ? <WorkoutPlaceRow sessionId={workout.id} /> : null}
      {sharing && card ? <ShareSheet card={card} note={cardNote} sessionId={id} onDismiss={() => setSharing(false)} /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { marginHorizontal: -layout.gutter },
  head: { flexDirection: "row", gap: space.inset },
  // The name level with the athlete's head, what it came to with the feet.
  words: { flex: 1, justifyContent: "space-between", gap: space.md },
  name: { gap: space.xs },
  section: { gap: space.sm },
  heading: { paddingBottom: space.xs },
});
