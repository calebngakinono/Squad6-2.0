import { weekStart, type WorkoutMetric } from "@squad-six/shared";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { AppState, StyleSheet, View } from "react-native";
import { Button } from "@/components/button";
import { ButtonRow } from "@/components/button-row";
import type { Fact } from "@/components/facts";
import { Loading } from "@/components/loading";
import { Notice } from "@/components/notice";
import { T } from "@/components/screen-text";
import { splitUnit } from "@/components/stat";
import { timeFact } from "@/features/history/log";
import { useUnitSystem } from "@/features/settings/units";
import { deviceToday } from "@/lib/today";
import { space } from "@/theme/tokens";
import { fromWatch } from "../evidence/heart-rate";
import { appleHealth } from "../evidence/healthkit";
import { summarizeHeartRate } from "../evidence/match";
import { AfterWorkout } from "../finish/after-workout";
import { HeartRateAccessNotice } from "../heart-rate-access";
import { Measured } from "../measured";
import { formatDistance } from "../result-format";
import { fetchWorkoutMetrics } from "../transport";
import { useRulesAt } from "../use-scoring-start";
import { recordedBy, type Candidate } from "./candidates";
import { whatCounts, type Heart } from "./counts";
import { importErrorMessage } from "./errors";
import { dismissCandidate, importCandidate, type ImportResult } from "./store";

/** Finished this recently, someone has "just" completed it. */
const JUST_NOW = 3 * 60 * 60 * 1000;

// "Did you just complete this workout?" One that another app or a watch saved to Apple Health, offered in a notification and
// on Home. It lies in the dark until it is added. Then the sun comes up over it like over any other workout, with what it
// earned and what it did for the week and the squad.
export function AddWorkout({ userId, found }: { userId: string; found: Candidate }) {
  const miles = useUnitSystem() === "us";
  const heart = useHeartRate(found);
  const rules = useRulesAt(found.start);
  const [just] = useState(() => Date.now() - found.end < JUST_NOW);
  const [lastWeek] = useState(() => deviceToday(new Date(found.start)) < weekStart(deviceToday()));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ImportResult | null>(null);
  const added = result?.status === "imported" ? result.sessionId : null;
  const metrics = useMetrics(added);

  // A watch measures heart rate through every workout: none readable means access is most likely off.
  const hidden = heart === null && fromWatch(found);
  const seconds = Math.floor((found.end - found.start) / 1000);
  const far = found.distanceM ? splitUnit(formatDistance(found.distanceM, miles)) : null;
  const facts: Fact[] = [
    timeFact(seconds),
    ...(far ? [{ value: far.value, label: miles ? "miles" : "kilometers" }] : []),
    ...(found.energyKcal ? [{ value: Math.round(found.energyKcal).toLocaleString("en-US"), label: "kcal, estimated" }] : []),
  ];

  async function add() {
    setBusy(true);
    setError(null);
    try {
      setResult(await importCandidate(userId, found));
    } catch (e) {
      setError(importErrorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  const question = added
    ? null
    : result
      ? {
          words: (
            <View style={styles.words} accessibilityLiveRegion="polite">
              <T variant="heading" accessibilityRole="header">
                Already in Squad Six
              </T>
              <T tone="textSecondary">You recorded this workout here too, so it counts once.</T>
            </View>
          ),
          answers: (
            <ButtonRow>
              <Button label="Done" variant="secondary" onPress={() => router.back()} />
              <Button label="See workout" onPress={() => router.replace({ pathname: "/past-workout/[id]", params: { id: result.sessionId } })} />
            </ButtonRow>
          ),
        }
      : {
          words: (
            <View style={styles.words}>
              {heart === undefined ? (
                <Loading line label="Looking for its heart rate" />
              ) : (
                <T tone="textSecondary" accessibilityLiveRegion="polite">
                  {whatCounts({ heart, hidden, rules, activity: found.squadActivity, seconds, lastWeek })}
                </T>
              )}
              {hidden ? <HeartRateAccessNotice /> : null}
            </View>
          ),
          answers: (
            <View style={styles.answers}>
              {error ? <Notice message={error} /> : null}
              {/* With its answers, so that it is there however much of the page fits above them. */}
              <T variant="heading" accessibilityRole="header">
                {just ? "Did you just complete this workout?" : "Did you complete this workout?"}
              </T>
              <ButtonRow>
                <Button
                  label="Not mine"
                  variant="secondary"
                  accessibilityHint="Squad Six won't ask about this workout again"
                  disabled={busy}
                  onPress={() => {
                    dismissCandidate(userId, found.id);
                    router.back();
                  }}
                />
                <Button label="Yes, add it" busy={busy} onPress={() => void add()} />
              </ButtonRow>
            </View>
          ),
        };

  return (
    <AfterWorkout
      workout={{
        activity: found.squadActivity,
        activityName: found.title,
        name: found.title,
        startedAt: new Date(found.start).toISOString(),
        seconds,
        facts,
        climbs: [],
        from: recordedBy(found),
      }}
      server={added ? { id: added, state: "submitted", started_at: new Date(found.start).toISOString(), ended_at: new Date(found.end).toISOString() } : null}
      fresh
      question={question}
      help={hidden ? <HeartRateAccessNotice /> : undefined}
      measured={<Measured seconds={seconds} metrics={metrics} app={recordedBy(found)} imported />}
      healthConnected
      leave={{ label: "Done", onPress: () => router.back() }}
    />
  );
}

/**
 * How much of a workout has heart rate in Apple Health: undefined while it is read, null for none. Read again on coming back
 * to the app, after turning it on in Settings.
 */
function useHeartRate(found: Candidate): Heart | null | undefined {
  const [heart, setHeart] = useState<Heart | null | undefined>(undefined);
  const [look, setLook] = useState(0);
  useEffect(() => {
    const sub = AppState.addEventListener("change", (next) => next === "active" && setLook((n) => n + 1));
    return () => sub.remove();
  }, []);
  useEffect(() => {
    let live = true;
    const span = { start: found.start, end: found.end };
    appleHealth.heartRate(span).then(
      (samples) => {
        const hr = summarizeHeartRate(samples, span);
        if (live) setHeart(hr ? { coverage: (hr.minutes * 60_000) / (span.end - span.start), avg: hr.avg } : null);
      },
      () => {
        if (live) setHeart(null);
      },
    );
    return () => {
      live = false;
    };
  }, [found, look]);
  return heart;
}

/** What was measured in it, as the server keeps it. */
function useMetrics(sessionId: string | null): WorkoutMetric[] {
  const [metrics, setMetrics] = useState<WorkoutMetric[]>([]);
  useEffect(() => {
    if (!sessionId) return;
    let live = true;
    fetchWorkoutMetrics(sessionId).then(
      (all) => live && setMetrics(all),
      () => {},
    );
    return () => {
      live = false;
    };
  }, [sessionId]);
  return metrics;
}

const styles = StyleSheet.create({
  words: { gap: space.sm },
  answers: { gap: space.inset },
});
