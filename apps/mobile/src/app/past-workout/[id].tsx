import { loadErrorMessage } from "@/lib/errors";
import { useUnitSystem } from "@/features/settings/units";
import type { AttachedEvidence, SocialWorkoutCard, WorkoutMetric, WorkoutScore } from "@squad-six/shared";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { View } from "react-native";
import { Button } from "@/components/button";
import { Loading } from "@/components/loading";
import { Notice } from "@/components/notice";
import { Screen } from "@/components/screen";
import { T } from "@/components/screen-text";
import { splitUnit } from "@/components/stat";
import { loadMyWorkout } from "@/features/history/api";
import { activityLabel } from "@/features/history/view";
import { formatDuration } from "@/features/workout/machine";
import { ShareWorkoutButton } from "@/features/chat/share-workout-button";
import { Lane, LaneGroup } from "@/features/workout/lanes";
import { ResultCard } from "@/features/workout/result-card";
import { shareCardImage, type CardHandle } from "@/lib/share-image";
import { OutcomeCard } from "@/features/workout/outcome-card";
import { formatDistance } from "@/features/workout/result-format";
import { fetchEvidence, fetchWorkoutMetrics, fetchWorkoutScore, fetchWorkoutSets } from "@/features/workout/transport";
import type { LoggedRow } from "@/features/strength/history";
import { PastSets } from "@/features/strength/past-sets";
import { WorkoutPlaceRow } from "@/features/places/workout-place";
import { useOutcome } from "@/features/workout/use-outcome";
import { useWorkout } from "@/features/workout/use-workout";
import { canRecheckHeartRate } from "@/features/workout/evidence/heart-rate";
import { recheckWorkoutHeartRate } from "@/features/workout/evidence/recheck";
import { HeartRateAccessNotice } from "@/features/workout/heart-rate-access";
import { space } from "@/theme/tokens";

type Loaded = {
  workout: NonNullable<Awaited<ReturnType<typeof loadMyWorkout>>>;
  score: WorkoutScore | null;
  metrics: WorkoutMetric[];
  /** The app that recorded it, for an imported workout ("Ladder"). */
  source: string | null;
  /** Gym sets logged in it. */
  sets: LoggedRow[];
  /** The Apple Health record behind it, if any. */
  record: AttachedEvidence | null;
};

// One past workout: how the server scored it, then what was measured (each with its source).
export default function PastWorkoutScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { health } = useWorkout();
  const result = useOutcome(loaded?.workout ?? null, loaded?.score ?? null);
  const cardRef = useRef<CardHandle>(null);
  // Bumped to load the workout again (after its heart rate was added and it was rescored).
  const [reload, setReload] = useState(0);
  const [recheck, setRecheck] = useState<"idle" | "busy" | "none" | "failed">("idle");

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
        if (!cancelled) setLoaded({ workout, score, metrics, source: record?.source_name ?? null, sets, record });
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

  const miles = useUnitSystem() === "us";
  const metric = (name: WorkoutMetric["metric"], sources: WorkoutMetric["source"][]) =>
    loaded?.metrics.find((m) => m.metric === name && sources.includes(m.source));
  const distance = metric("distance_m", ["gps"]);
  const watchDistance = metric("distance_m", ["healthkit", "health_connect"]);
  const steps = metric("steps", ["pedometer"]);
  const heartRate = metric("avg_heart_rate", ["healthkit", "health_connect"]);
  const energy = metric("active_energy_kcal", ["healthkit", "health_connect"]);
  const imported = loaded?.workout.origin === "imported";
  const recordedBy = loaded?.source ?? "another app";
  // A GPS distance of zero means GPS recorded none (no signal, location off), not that the person covered
  // zero: prefer Apple Health's distance then, and otherwise say "Not recorded" instead of "0.00 mi".
  const shownDistance =
    distance && distance.value > 0
      ? { ...splitUnit(formatDistance(distance.value, miles)), source: "Phone GPS" }
      : watchDistance && watchDistance.value > 0
        ? { ...splitUnit(formatDistance(watchDistance.value, miles)), source: "Synced from Apple Health" }
        : distance
          ? { value: "Not recorded", unit: undefined, source: "Phone GPS" }
          : null;

  // The result card leads, the same one a Social post shows, from what the server stored and decided.
  // Distance only from the phone's GPS as the server kept it (a watch's distance stays in its own row).
  const outcome = result.outcome;
  const card: SocialWorkoutCard | null =
    loaded && outcome && outcome.kind !== "scoring" && outcome.kind !== "stuck"
      ? {
          activity: loaded.workout.activity,
          name: loaded.workout.activity_name ?? undefined,
          active_minutes: (loaded.workout.active_seconds ?? 0) / 60,
          local_date: loaded.workout.local_date,
          outcome: outcome.kind === "counted" ? "counted" : outcome.kind === "unverified" ? "unverified" : "other",
          points: outcome.kind === "counted" ? outcome.points : 0,
          distance_m: distance && distance.value > 0 ? distance.value : undefined,
        }
      : null;
  const cardNote = outcome?.kind === "in_review" ? "In review, no points yet" : outcome?.kind === "unverified" ? undefined : "No points";

  // One ground throughout (2026-12-10: no black "floodlit" screen in light mode).
  return (
    <Screen header>
      <Stack.Screen options={{ headerShown: true, title: loaded ? activityLabel(loaded.workout.activity, loaded.workout.activity_name) : "Workout" }} />
      {error && <Notice message={error} action={{ label: "Back", onPress: () => router.back() }} />}
      {!loaded && !error && <Loading label="Loading workout" />}
      {loaded && (
        <>
          {card && (
            <View style={{ gap: space.xxs }}>
              <ResultCard card={card} cardRef={cardRef} note={cardNote} />
              <Button label="Share as image" variant="ghost" onPress={() => void shareCardImage(cardRef)} accessibilityHint="Opens the share sheet with this card as a picture" />
            </View>
          )}
          {imported && (
            <T tone="textMuted">{`Imported from ${recordedBy} via Apple Health.`}</T>
          )}

          {result.outcome && (
            <OutcomeCard
              outcome={result.outcome}
              score={result.score}
              activity={loaded.workout.activity}
              healthConnected={health.connected}
              retry={() => void result.retry()}
              retrying={result.retrying}
              retryFailed={result.retryFailed}
            />
          )}
          {recheckable && (
            <View style={{ gap: space.sm }}>
              <T variant="label">No heart rate came with this workout</T>
              <T tone="textMuted">{"Your watch measured it, but Squad Six couldn't read it. Once heart rate is on in Apple Health, check again and this workout is scored with it."}</T>
              <Button
                label="Check heart rate again"
                variant="secondary"
                busy={recheck === "busy"}
                onPress={() => void checkHeartRate()}
                accessibilityHint="Reads this workout's heart rate from Apple Health and rescores it"
              />
              {recheck === "none" && <HeartRateAccessNotice />}
              {recheck === "failed" && <Notice message="Couldn't send it. Check your connection and try again." />}
            </View>
          )}
          {result.outcome && ["counted", "unverified", "not_counted", "in_review", "not_scored"].includes(result.outcome.kind) && (
            <ShareWorkoutButton sessionId={loaded.workout.id} />
          )}

          {/* Nothing to list (a timer-only workout, its time on the card): no empty ruled box. */}
          {(imported || !card || shownDistance || steps || heartRate || energy) && (
          <LaneGroup>
            {/* The card shows the time; the row stays where it needs its source (imported) or there's no card. */}
            {(imported || !card) && (
              <Lane
                value={formatDuration(loaded.workout.active_seconds ?? 0)}
                label={imported ? "Duration" : "Active time"}
                source={imported ? `Recorded by ${recordedBy}` : "Squad Six timer"}
                last={!shownDistance && !steps && !heartRate && !energy}
              />
            )}
            {shownDistance && (
              <Lane value={shownDistance.value} unit={shownDistance.unit} label="Distance" source={shownDistance.source} last={!steps && !heartRate && !energy} />
            )}
            {steps && <Lane value={steps.value.toLocaleString("en-US")} label="Steps" source="Phone step counter" last={!heartRate && !energy} />}
            {heartRate && (
              <Lane value={`${Math.round(heartRate.value)}`} unit="bpm" label="Average heart rate" source="Synced from Apple Health" last={!energy} />
            )}
            {/* Calories are always someone's estimate: say whose. */}
            {energy && <Lane value={`${Math.round(energy.value)}`} unit="kcal" label="Active energy" source={`Estimated by ${recordedBy}, synced from Apple Health`} last />}
          </LaneGroup>
          )}

          {loaded.sets.length > 0 && <PastSets rows={loaded.sets} />}
          <WorkoutPlaceRow sessionId={loaded.workout.id} />
        </>
      )}
    </Screen>
  );
}
