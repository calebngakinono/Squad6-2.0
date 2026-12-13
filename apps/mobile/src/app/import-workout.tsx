import { router, Stack, useLocalSearchParams } from "expo-router";
import { useUnitSystem } from "@/features/settings/units";
import { useEffect, useState } from "react";
import { AppState, StyleSheet, View } from "react-native";
import { Button } from "@/components/button";
import { ButtonRow } from "@/components/button-row";
import { CelebrationRing } from "@/components/celebration-ring";
import { EmptyState } from "@/components/empty-state";
import { Notice } from "@/components/notice";
import { Screen } from "@/components/screen";
import { T } from "@/components/screen-text";
import { haptic } from "@/lib/haptics";
import { useSession } from "@/lib/session";
import { activityLabel } from "@/features/history/view";
import { formatDistance } from "@/features/workout/tracking/track";
import { appleHealth } from "@/features/workout/evidence/healthkit";
import { summarizeHeartRate } from "@/features/workout/evidence/match";
import { fromWatch } from "@/features/workout/evidence/heart-rate";
import { HeartRateAccessNotice } from "@/features/workout/heart-rate-access";
import { Icon } from "@/components/icon";
import { sourceLabel } from "@/features/workout/import/candidates";
import { dismissCandidate, findPending, importCandidate, type ImportResult } from "@/features/workout/import/store";
import { useTheme } from "@/theme/theme";
import { radius, space } from "@/theme/tokens";

const time = (ms: number) => new Date(ms).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
const day = (ms: number) => {
  const d = new Date(ms);
  const today = new Date();
  const yesterday = new Date(today.getTime() - 24 * 60 * 60 * 1000);
  if (d.toDateString() === today.toDateString()) return "Today";
  if (d.toDateString() === yesterday.toDateString()) return "Yesterday";
  return d.toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" });
};

// "Did you just complete this workout?" A workout another app (Ladder, Apple Fitness, a watch) saved to
// Apple Health, offered from a notification or the card on Home. Adding it makes it a Squad Six workout,
// checked like any other; points need heart rate from a watch. After adding: what it earned and why.
export default function ImportWorkoutScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { session } = useSession();
  const userId = session!.user.id;
  const t = useTheme();
  const [candidate] = useState(() => (id ? findPending(userId, id) : undefined));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ImportResult | null>(null);
  const miles = useUnitSystem() === "us";
  // Whether a watch recorded heart rate through it: that decides if it can earn points (70% of it, the
  // same rule as any workout), so say so before the person decides.
  const [heart, setHeart] = useState<{ coverage: number; avg: number } | null | undefined>(undefined);
  // Read again on coming back to the app (after turning heart rate on in Settings).
  const [look, setLook] = useState(0);
  useEffect(() => {
    const sub = AppState.addEventListener("change", (next) => next === "active" && setLook((n) => n + 1));
    return () => sub.remove();
  }, []);
  useEffect(() => {
    if (!candidate) return;
    let live = true;
    const span = { start: candidate.start, end: candidate.end };
    appleHealth
      .heartRate(span)
      .then((samples) => {
        const hr = summarizeHeartRate(samples, span);
        if (live) setHeart(hr ? { coverage: (hr.minutes * 60_000) / (span.end - span.start), avg: hr.avg } : null);
      })
      .catch(() => live && setHeart(null));
    return () => {
      live = false;
    };
  }, [candidate, look]);
  const canScore = !!heart && heart.coverage >= 0.7;
  // A watch measures heart rate through every workout: none readable means access is most likely off.
  const heartBlocked = heart === null && !!candidate && fromWatch(candidate);

  if (!candidate) {
    return (
      <Screen header>
        <Stack.Screen options={{ headerShown: true, title: "Workout" }} />
        <EmptyState
          title="Nothing to add"
          message="This workout was already added, dismissed, or removed from Apple Health."
          action={{ label: "Done", onPress: () => router.back() }}
        />
      </Screen>
    );
  }

  const minutes = Math.round((candidate.end - candidate.start) / 60_000);
  const details = [
    `${minutes} min`,
    candidate.distanceM ? formatDistance(candidate.distanceM, miles) : null,
    candidate.energyKcal ? `${Math.round(candidate.energyKcal)} kcal (estimated)` : null,
  ].filter(Boolean).join(" · ");
  const source = sourceLabel(candidate);

  async function add() {
    setBusy(true);
    setError(null);
    try {
      const r = await importCandidate(userId, candidate!);
      haptic.success();
      setResult(r);
    } catch (e) {
      const code = (e as { message?: string })?.message ?? "";
      setError(
        code === "manual_record"
          ? "Workouts typed into Apple Health by hand can't be added."
          : code === "too_old"
            ? "Only workouts from the last 7 days can be added."
            : code === "timezone_required"
              ? "Set your home time zone in Settings first."
              : "Couldn't add it. Check your connection and try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  if (result) {
    const already = result.status === "already_recorded";
    return (
      <Screen
        header
        footer={
          <ButtonRow>
            <Button label="Done" variant="secondary" onPress={() => router.back()} />
            <Button label="See workout" onPress={() => router.replace({ pathname: "/past-workout/[id]", params: { id: result.sessionId } })} />
          </ButtonRow>
        }
      >
        <Stack.Screen options={{ headerShown: true, title: candidate.title }} />
        {result.points > 0 && <CelebrationRing size={96} />}
        <View style={styles.result} accessibilityLiveRegion="polite">
          <T variant="title" align="center">
            {already ? "Already in Squad Six" : result.points > 0 ? `+${result.points} points` : "Added to your workouts"}
          </T>
          <T tone="textMuted" align="center">
            {already
              ? "You recorded this workout here too, so it counts once."
              : result.points > 0
                ? "Verified by your watch's heart rate."
                : "Counts toward your weekly goal. No points: it needs heart rate from a watch."}
          </T>
        </View>
        {!already && result.points === 0 && heartBlocked && <HeartRateAccessNotice />}
      </Screen>
    );
  }

  return (
    <Screen
      header
      footer={
        <ButtonRow>
          <Button
            label="Not mine"
            variant="secondary"
            accessibilityHint="Squad Six won't ask about this workout again"
            disabled={busy}
            onPress={() => {
              dismissCandidate(userId, candidate.id);
              router.back();
            }}
          />
          <Button label="Yes, add workout" busy={busy} onPress={() => void add()} />
        </ButtonRow>
      }
    >
      <Stack.Screen options={{ headerShown: true, title: "Workout detected" }} />
      <View style={[styles.board, { backgroundColor: t.color.board }]} accessible accessibilityLabel={`${candidate.title}, ${details}, from ${source}, ${day(candidate.start)} ${time(candidate.start)} to ${time(candidate.end)}`}>
        <T variant="title" tone="onBoard">
          {candidate.title}
        </T>
        <T tone="onBoard">{details}</T>
        <T variant="small" tone="onBoardMuted">
          {`${day(candidate.start)}, ${time(candidate.start)} to ${time(candidate.end)}`}
        </T>
        <T variant="small" tone="onBoardMuted">
          {`From ${source}${candidate.deviceName && candidate.deviceName !== source ? ` on ${candidate.deviceName}` : ""}, via Apple Health`}
        </T>
      </View>
      <View style={[styles.evidence, { backgroundColor: t.color.surface }]} accessible accessibilityLiveRegion="polite">
        <Icon name={canScore ? "heart.fill" : "heart"} size={20} color={canScore ? t.color.accentText : t.color.textMuted} />
        <View style={styles.evidenceText}>
          <T variant="label">
            {heart === undefined ? "Checking heart rate…" : canScore ? `Heart rate from your watch, avg ${Math.round(heart!.avg)} bpm` : "No heart rate for most of it"}
          </T>
          <T variant="small" tone="textMuted">
            {heart === undefined
              ? "In Apple Health, for the time of this workout."
              : canScore
                ? "It can earn points."
                : "Counts toward your weekly goal, but no points."}
          </T>
        </View>
      </View>
      {heartBlocked && <HeartRateAccessNotice />}
      <View style={styles.question}>
        <T variant="headline">Did you just complete this workout?</T>
        <T tone="textMuted">
          {`Added as a ${activityLabel(candidate.squadActivity).toLowerCase()} workout.`}
        </T>
      </View>
      {error && <Notice message={error} tone="warning" />}
    </Screen>
  );
}

const styles = StyleSheet.create({
  board: { padding: space.lg, gap: space.xs, borderRadius: radius.card, borderCurve: "continuous" },
  question: { gap: space.xs },
  evidence: { flexDirection: "row", alignItems: "center", gap: space.md, padding: space.md, borderRadius: radius.tile, borderCurve: "continuous" },
  evidenceText: { flex: 1, gap: 2 },
  result: { gap: space.sm, alignItems: "center" },
});
