import { seasonOf, type AttachedEvidence, type MyWorkout, type WorkoutMetric, type WorkoutScore } from "@squad-six/shared";
import { Stack, useLocalSearchParams } from "expo-router";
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
import { timeFact, whenLine, workoutName } from "@/features/history/log";
import { shareCard } from "@/features/history/share-card";
import { openShare } from "@/features/history/share";
import { WorkoutPlaceRow } from "@/features/places/workout-place";
import { useUnitSystem } from "@/features/settings/units";
import { previewPlan } from "@/features/strength/actions";
import { Athlete, athleteWidth } from "@/features/strength/athlete/athlete";
import { workedBy, workedLine } from "@/features/strength/athlete/worked";
import { repeatPlan, summarize, type PastWorkout } from "@/features/strength/history";
import { exerciseByName } from "@/features/strength/library";
import { recordsBySession } from "@/features/strength/records";
import { goalOf } from "@/features/strength/setup";
import { newId, useStrength } from "@/features/strength/store";
import { historyKey } from "@/features/strength/templates";
import { WhatYouDid } from "@/features/strength/what-you-did";
import { canRecheckHeartRate, fromWatch } from "@/features/workout/evidence/heart-rate";
import { recheckWorkoutHeartRate } from "@/features/workout/evidence/recheck";
import { HeartRateAccessNotice } from "@/features/workout/heart-rate-access";
import { Measured, measuresOf } from "@/features/workout/measured";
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

  const { gps, distance } = measuresOf(loaded?.metrics ?? []);
  const sets = lifted?.exercises.reduce((n, e) => n + e.sets.length, 0) ?? 0;
  const count = lifted?.exercises.length ?? 0;
  const far = distance ? splitUnit(formatDistance(distance.value, miles)) : null;
  const facts: Fact[] = workout
    ? [
        ...(outcome?.kind === "counted" ? [{ value: outcome.points.toLocaleString("en-US"), label: outcome.points === 1 ? "point" : "points", tone: "accent" as const }] : []),
        ...(far ? [{ value: far.value, label: miles ? "miles" : "kilometers" }] : []),
        timeFact(workout.active_seconds ?? 0),
        ...(lifted ? [{ value: `${count}`, label: count === 1 ? "exercise" : "exercises" }, { value: `${sets}`, label: sets === 1 ? "set" : "sets" }] : []),
      ]
    : [];
  const worked = workedBy(lifted?.exercises.map((e) => exerciseByName(e.name)) ?? []);
  const records = strength.complete ? recordsBySession(strength.workouts).get(id) : undefined;

  // Its distance only as the phone's own GPS had it.
  const shared = workout ? shareCard(workout, outcome, gps?.value) : null;

  const large = fontScale > layout.largeText;
  const athlete = lifted && !large ? Math.round(Math.min(height * 0.27, 230)) : 0;
  const tall = insets.top + NAV + (athlete ? athlete + 2 * space.md : Math.round(Math.min(height * 0.2, 170)));
  // A watch always measures heart rate: a record of one without any means that Squad Six isn't allowed to read it.
  const hidden = !!loaded?.record && fromWatch(loaded.record) && loaded.record.hr_samples === null;
  const outcomeCard = workout && outcome && (
    <OutcomeCard
      outcome={outcome}
      score={result.score}
      activity={workout.activity}
      imported={imported}
      help={recheckable ? null : hidden ? <HeartRateAccessNotice /> : undefined}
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
                plan: repeatPlan(lifted, { level: strength.level, unit, history: strength.history, newId, goal: goalOf(strength.prefs.setup) }),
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
          headerRight: shared
            ? () => (
                <Field on={!past}>
                  <IconButton
                    icon="square.and.arrow.up"
                    label="Share this workout"
                    onPress={() => openShare({ card: shared, done: { sets: lifted?.exercises.map((e) => e.sets.length), bests: records?.size }, name, sessionId: id })}
                  />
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
                    {whenLine(workout.started_at, athlete ? "short" : "long")}
                  </T>
                  {imported ? (
                    <T variant="small" tone="textSecondary">
                      {`From ${recordedBy}, through Apple Health`}
                    </T>
                  ) : null}
                </View>
                <Facts facts={facts} arrange={lifted ? "stacked" : "beside"} label={[...facts.map((f) => f.spoken ?? `${f.value} ${f.label}`), workedLine(worked)].filter(Boolean).join(", ")} />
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
          <T tone="textSecondary">
            {`Your watch measured it, but Squad Six couldn't read it. Turn on heart rate in Apple Health, then check again${outcome?.kind === "not_scored" ? "." : " and this workout is scored with it."}`}
          </T>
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

      {lifted ? <WhatYouDid exercises={lifted.exercises.map((e) => ({ ...e, record: records?.get(historyKey(e.name)) }))} unit={unit} /> : null}

      {outcome?.kind === "counted" ? outcomeCard : null}

      {loaded ? <Measured seconds={loaded.workout.active_seconds ?? 0} metrics={loaded.metrics} app={loaded.source} imported={imported} /> : null}
      {workout ? <WorkoutPlaceRow sessionId={workout.id} /> : null}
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
});
