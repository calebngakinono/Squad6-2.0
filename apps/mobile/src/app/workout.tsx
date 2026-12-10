import { router, Stack } from "expo-router";
import { useUnitSystem } from "@/features/settings/units";
import { useEffect } from "react";
import { Alert, Linking, Pressable, StyleSheet, View } from "react-native";
import { Badge, type BadgeTone } from "@/components/badge";
import { Button } from "@/components/button";
import { ButtonRow } from "@/components/button-row";
import { EmptyState } from "@/components/empty-state";
import { Notice } from "@/components/notice";
import { Screen } from "@/components/screen";
import { T } from "@/components/screen-text";
import { splitUnit } from "@/components/stat";
import { FinishTrail } from "@/features/goals/finish-trail";
import { activityInfo, formatDuration, stateOf } from "@/features/workout/machine";
import { ShareWorkoutButton } from "@/features/chat/share-workout-button";
import { Block, fieldHeader, Lane, LaneGroup, MinuteLine } from "@/features/workout/lanes";
import { OutcomeCard } from "@/features/workout/outcome-card";
import { GymDock } from "@/features/strength/gym-dock";
import { StrengthSession } from "@/features/strength/strength-session";
import { useStrength } from "@/features/strength/store";
import { useSession } from "@/lib/session";
import { GuideLive } from "@/features/guide/guide-live";
import { checkHealthEvidence, clearFinishedWorkout, connectAppleHealth, liveSeconds, transitionWorkout } from "@/features/workout/store";
import { formatDistance, formatPace, formatSpeed } from "@/features/workout/tracking/track";
import { PLACES, paceStatus, usesGps } from "@/features/workout/session-setup";
import { formatPaceGoal } from "@/features/guide/format";
import { useOutcome } from "@/features/workout/use-outcome";
import { useNow, useWorkout } from "@/features/workout/use-workout";
import { haptic } from "@/lib/haptics";
import { Field, useTheme } from "@/theme/theme";
import { minTouch, radius, space, state as pressState } from "@/theme/tokens";

const STATE_BADGE: Record<string, { label: string; tone: BadgeTone }> = {
  active: { label: "Recording", tone: "success" },
  paused: { label: "Paused", tone: "warning" },
  finished: { label: "Finished", tone: "neutral" },
};

// The live workout, and its summary once finished. Glanceable mid-workout: one huge timer, the
// phone's own measurements with their source, and Pause/Finish side by side at the bottom. Once
// finished, the result leads: the ring, the points, where the week stands, then the details.
export default function WorkoutScreen() {
  const { workout, server, pending, syncing, notice, tracking, health, score } = useWorkout();
  const state = workout ? stateOf(workout.events) : null;
  const now = useNow(state === "active");
  // What happened to the workout once it is on the server (read again while it is being scored).
  const finishedOnServer = state === "finished" && pending === 0 && server && server.state !== "active" && server.state !== "paused";
  const result = useOutcome(finishedOnServer ? server : null, score);
  const { session } = useSession();
  const { unit } = useStrength(session!.user.id);
  const t = useTheme();
  const units = useUnitSystem();

  // The "you did it" buzz, once, when a finished workout is safely on the server.
  const landed = state === "finished" && pending === 0 && !tracking.pending;
  useEffect(() => {
    if (landed) haptic.success();
  }, [landed]);

  if (!workout || !state) {
    return (
      <Screen header>
        <Stack.Screen options={{ headerShown: true, title: "Workout" }} />
        <EmptyState
          title="No workout in progress"
          message="Start one from Home."
          action={{ label: "Back", onPress: () => router.back() }}
        />
      </Screen>
    );
  }

  const info = activityInfo(workout.activity);
  // Indoors (treadmill, trainer) the phone records no GPS, so nothing here waits for a signal.
  const gpsOn = usesGps(workout.activity, workout.indoor);
  const place = PLACES[workout.activity];
  const title = workout.indoor && place ? `${place.indoor} ${info.label.toLowerCase()}` : info.label;
  const open = state === "active" || state === "paused";
  const synced = pending === 0 && !tracking.pending;
  // After finishing, show the server's official active time once it has it.
  const seconds = !open && synced && server?.active_seconds != null ? server.active_seconds : liveSeconds(workout, now);

  const syncLabel = synced
    ? "Saved"
    : syncing
      ? "Saving…"
      : pending > 0
        ? `${pending} change${pending === 1 ? "" : "s"} saved on this phone, will sync when online`
        : open
          ? "Saved"
          : "Measurements saved on this phone, will upload when online";

  // Official numbers come from the server after the finish; until then, what this phone measured.
  // Numbers synced from Apple Health are shown separately, never mixed into the phone's own.
  const official = Object.fromEntries(
    (tracking.metrics ?? []).filter((m) => m.source === "gps" || m.source === "pedometer").map((m) => [m.metric, m.value]),
  );
  const confirmed = tracking.metrics !== null;
  const distance = official.distance_m ?? tracking.distanceM;
  const steps = official.steps ?? tracking.steps;
  const miles = units === "us";
  const rate = distance == null ? null : workout.activity === "cycle" ? formatSpeed(distance, seconds, miles) : formatPace(distance, seconds, miles);
  // After the workout, no distance at all means GPS didn't record one (no usable signal, location off, or
  // not moving), not that the person covered zero: say so instead of showing "0.00 mi".
  const noDistance = !open && distance === 0;
  const stats = [
    distance != null &&
      (noDistance
        ? { label: "Distance", text: "Not recorded", source: "Phone GPS", plain: true }
        : { label: "Distance", text: formatDistance(distance, miles), source: "Phone GPS" }),
    rate != null && { label: workout.activity === "cycle" ? "Average speed" : "Average pace", text: rate, source: "Phone GPS" },
    steps != null && { label: "Steps", text: steps.toLocaleString(), source: "Phone step counter" },
  ].filter((x) => x !== false);

  const gpsNote = !gpsOn || !open
    ? null
    : tracking.gps === "denied"
      ? "Location is turned off for Squad Six, so this workout is recording time only."
      : tracking.gps === "unavailable"
        ? "Location isn't available on this phone right now. This workout is recording time only."
        : tracking.gps === "on" && tracking.distanceM === 0 && state === "active"
          ? "Distance starts once you are moving and the GPS signal is good."
          : state === "paused"
            ? "Location is off while the workout is paused."
            : null;

  const badge = STATE_BADGE[state] ?? { label: "Discarded", tone: "danger" as const };
  const finished = !open && state === "finished";

  // The phone's figures as lanes. While recording the first (distance) is large; once finished the
  // active time leads them, from the server's official number when it has one.
  const laneFigures = stats.map((s, i) => {
    const { value, unit } = "plain" in s ? { value: s.text, unit: undefined } : splitUnit(s.text);
    return { key: s.label, label: s.label, value, unit, source: confirmed ? s.source : `${s.source}, live`, big: open && i === 0 };
  });
  const showTime = !open;
  const measurements =
    (laneFigures.length > 0 || showTime) && (
      <LaneGroup>
        {showTime && (
          <Lane
            label="Active time"
            value={formatDuration(seconds)}
            source="Squad Six timer"
            big={!finished}
            count={finished}
            last={laneFigures.length === 0}
          />
        )}
        {laneFigures.map((f, i) => (
          <Lane key={f.key} label={f.label} value={f.value} unit={f.unit} source={f.source} big={f.big} count={finished} last={i === laneFigures.length - 1} />
        ))}
      </LaneGroup>
    );

  const confirmFinish = () =>
    Alert.alert("Finish this workout?", `Active time ${formatDuration(seconds)}.`, [
      { text: "Keep going", style: "cancel" },
      { text: "Finish", onPress: () => transitionWorkout("finish") },
    ]);
  // The gym keeps the thumb on the sets: the next set and Log set sit at the bottom, Pause beside the
  // timer at the top and Finish in the top corner, where it is out of the way until it is wanted.
  const gym = info.sets && open;

  const footer = gym ? (
    <GymDock workout={workout} running={state === "active"} unit={unit} onFinish={confirmFinish} />
  ) : open ? (
    <ButtonRow>
      {state === "active" ? (
        <Button label="Pause" variant="secondary" onPress={() => transitionWorkout("pause")} />
      ) : (
        <Button label="Resume" onPress={() => transitionWorkout("resume")} />
      )}
      <Button
        label="Finish"
        variant={state === "active" ? "primary" : "secondary"}
        onPress={confirmFinish}
      />
    </ButtonRow>
  ) : (
    <Button
      // Offline, the workout is already safe on this phone and keeps uploading in the background; it
      // is only cleared from the phone once everything has reached the server.
      label={synced ? "Done" : "Back to home"}
      accessibilityHint={synced ? undefined : "The workout keeps uploading in the background"}
      onPress={() => {
        clearFinishedWorkout();
        router.dismissTo("/");
      }}
    />
  );

  return (
    // A finished workout is an identity moment: it moves onto the floodlit field. Recording stays on the everyday
    // ground, which is easier on the eyes over a long session.
    <Field on={finished}>
    <Screen header footer={footer}>
      <Stack.Screen
        options={{
          headerShown: true,
          title,
          ...(finished ? fieldHeader(t.text) : null),
          headerBackVisible: !open,
          gestureEnabled: !open,
          headerRight: gym
            ? () => (
                <Pressable accessibilityRole="button" onPress={confirmFinish} hitSlop={space.sm} style={({ pressed }) => [styles.headerButton, pressed && { opacity: pressState.pressedOpacity }]}>
                  <T variant="label" tone="text">
                    Finish
                  </T>
                </Pressable>
              )
            : undefined,
        }}
      />

      {gym ? (
        <View style={styles.gymBar}>
          <View style={styles.gymTime}>
            <T variant="display" numeric numberOfLines={1} style={styles.gymTimer} accessibilityRole="timer" accessibilityLabel={`Active time ${Math.floor(seconds / 60)} minutes ${seconds % 60} seconds`}>
              {formatDuration(seconds)}
            </T>
            <T variant="caption" tone={synced ? "textMuted" : "warning"} accessibilityLiveRegion="polite">
              {state === "paused" ? "Paused" : syncLabel}
            </T>
          </View>
          {state === "active" && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Pause workout"
              onPress={() => transitionWorkout("pause")}
              style={({ pressed }) => [styles.pause, { backgroundColor: t.color.surfaceRaised }, pressed && { opacity: pressState.pressedOpacity }]}
            >
              <T variant="action">Pause</T>
            </Pressable>
          )}
        </View>
      ) : open ? (
        <View style={styles.timer}>
          <View style={styles.status}>
            <Badge label={badge.label} tone={badge.tone} />
          </View>
          <T
            variant="timer"
            // Always one line ("1:02:33"), shrinking to fit at the largest text sizes rather than wrapping.
            numberOfLines={1}
            adjustsFontSizeToFit
            style={styles.timerFigure}
            tone={state === "paused" ? "textMuted" : "text"}
            accessibilityRole="timer"
            accessibilityLabel={`Active time ${Math.floor(seconds / 60)} minutes ${seconds % 60} seconds`}
          >
            {formatDuration(seconds)}
          </T>
          <MinuteLine seconds={seconds} paused={state === "paused"} />
          <View style={styles.timerFoot}>
            <T variant="heading" tone="textMuted">
              Active time
            </T>
            <T variant="caption" tone={synced ? "textMuted" : "warning"} accessibilityLiveRegion="polite" style={styles.syncLabel}>
              {syncLabel}
            </T>
          </View>
        </View>
      ) : !finished ? (
        <View style={styles.done}>
          <Badge label={badge.label} tone={badge.tone} />
        </View>
      ) : null}

      {notice && <Notice message={notice} />}

      {gpsNote && (
        <Notice
          message={gpsNote}
          tone={tracking.gps === "denied" || tracking.gps === "unavailable" ? "warning" : "info"}
          action={tracking.gps === "denied" ? { label: "Open Settings", onPress: () => void Linking.openSettings() } : undefined}
        />
      )}

      {/* A guided plan leads while recording: the step you're on is the thing to glance at. */}
      {open && workout.guide && <GuideLive workout={workout} open seconds={seconds} distM={gpsOn ? tracking.distanceM : null} miles={miles} />}

      {finished && synced && result.outcome && (
        <OutcomeCard
          outcome={result.outcome}
          score={result.score}
          activity={workout.activity}
          healthConnected={health.connected}
          retry={() => void result.retry()}
          retrying={result.retrying}
          retryFailed={result.retryFailed}
          knownPlace={PLACES[workout.activity] ? (workout.indoor ? "indoors" : "outdoors") : null}
        />
      )}
      {/* The figures, each with its source: right after the result once finished, under the timer while recording. */}
      {finished && !synced && (
        <Block>
          <T variant="title">Saved on this phone</T>
          <T tone="textMuted">It uploads as soon as you&apos;re back online. You can leave this screen.</T>
        </Block>
      )}
      {measurements}
      {/* Then where the week stands. Mounted while recording too, to read the day count from before. */}
      {(open || finished) && <FinishTrail open={open} counted={finished && synced} />}
      {finished && synced && server && result.outcome && result.outcome.kind !== "scoring" && result.outcome.kind !== "stuck" && (
        <>
          <ShareWorkoutButton sessionId={server.id} />
          {/* Public sharing is always a choice: this opens the composer, nothing is posted until Post. */}
          <Button
            label="Share to Social"
            variant="secondary"
            accessibilityHint="Choose a caption and who sees it before posting"
            onPress={() =>
              router.push({
                pathname: "/social-new",
                params: {
                  workout: server.id,
                  activity: workout.activity,
                  minutes: String(Math.round(seconds / 60)),
                  points: result.outcome?.kind === "counted" ? String(result.outcome.points) : "0",
                  gps: gpsOn ? "1" : "0",
                },
              })
            }
          />
        </>
      )}

      {open && workout.paceGoalS ? <PaceGoal goal={workout.paceGoalS} distanceM={distance ?? null} seconds={seconds} miles={miles} /> : null}

      {!open && workout.guide && <GuideLive workout={workout} open={false} seconds={seconds} distM={null} miles={miles} />}

      {info.sets &&<StrengthSession workout={workout} open={open} running={state === "active"} />}

      {/* Rare and destructive, so it sits at the end of the page, away from Pause and Finish. */}
      {open && (
        <Button
          label="Discard workout"
          variant="destructiveGhost"
          onPress={() =>
            Alert.alert("Discard this workout?", "It won't count. This can't be undone.", [
              { text: "Keep", style: "cancel" },
              { text: "Discard", style: "destructive", onPress: () => transitionWorkout("cancel") },
            ])
          }
        />
      )}

      {finished && synced && health.available && (
        <Block gap={space.md}>
          <T variant="heading">Apple Health</T>
          {!health.connected ? (
            <>
              <T tone="textMuted">
                Wore a watch or used another fitness app? Connect Apple Health and Squad Six will attach that workout
                as evidence. It reads workouts and heart rate only, and never writes anything.
              </T>
              <Button label="Connect Apple Health" variant="secondary" onPress={() => void connectAppleHealth()} />
            </>
          ) : health.status === "attached" ? (
            <T tone="textMuted" accessibilityLiveRegion="polite">
              {`Matched a workout from ${health.attached?.source_name ?? "another app"}`}
              {health.attached ? `, covering ${Math.round(health.attached.overlap * 100)}% of this one` : ""}
              {health.attached?.hr_avg != null ? `. Average heart rate ${Math.round(health.attached.hr_avg)} bpm` : ""}
              {". Synced from Apple Health after the workout."}
            </T>
          ) : health.status === "closed" ? (
            <T tone="textMuted">Apple Health evidence can no longer be added to this workout.</T>
          ) : health.status === "none" ? (
            <>
              <T tone="textMuted" accessibilityLiveRegion="polite">
                No matching Apple Health workout found yet. Watches can take a while to sync, so Squad Six looks again
                each time you open the app for the next 24 hours.
              </T>
              <Button label="Check again" variant="secondary" onPress={() => void checkHealthEvidence()} />
            </>
          ) : (
            <T tone="textMuted">Looking in Apple Health…</T>
          )}
        </Block>
      )}
    </Screen>
    </Field>
  );
}

/** The pace goal against the average so far: "Goal 5:30 /km · 12 s ahead". Phone GPS, live. */
function PaceGoal({ goal, distanceM, seconds, miles }: { goal: number; distanceM: number | null; seconds: number; miles: boolean }) {
  const status = paceStatus(goal, distanceM, seconds);
  // Seconds per km shown in the person's unit.
  const shown = status ? Math.abs(Math.round(status.aheadS * (miles ? 1.609344 : 1))) : 0;
  const text = !status
    ? "Shows once you've covered a little ground"
    : shown < 3
      ? "On pace"
      : status.aheadS > 0
        ? `${shown} s ahead`
        : `${shown} s behind`;
  return (
    <Block>
      <View style={styles.paceRow} accessible accessibilityLabel={`Pace goal ${formatPaceGoal(goal, miles)}. ${text}`}>
        <T variant="heading">{`Goal ${formatPaceGoal(goal, miles)}`}</T>
        <T variant="metric" tone={status && status.aheadS >= -2 ? "accent" : "textMuted"} numeric>
          {text}
        </T>
      </View>
      <T variant="caption" tone="textMuted">
        Average pace from Phone GPS, live
      </T>
    </Block>
  );
}

const styles = StyleSheet.create({
  paceRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", gap: space.sm, flexWrap: "wrap" },
  timer: { gap: space.sm, paddingTop: space.xs },
  status: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  // The one huge figure, readable at arm's length mid-run.
  timerFigure: { fontSize: 120, lineHeight: 120, letterSpacing: -1 },
  timerFoot: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", gap: space.md, flexWrap: "wrap" },
  syncLabel: { flexShrink: 1, textAlign: "right" },
  gymBar: { flexDirection: "row", alignItems: "center", gap: space.md },
  gymTime: { flex: 1, gap: space.xxs },
  gymTimer: { fontSize: 64, lineHeight: 64 },
  pause: { minHeight: minTouch + 8, paddingHorizontal: space.lg, borderRadius: radius.bar, borderCurve: "continuous", alignItems: "center", justifyContent: "center" },
  headerButton: { minHeight: minTouch, minWidth: minTouch, alignItems: "center", justifyContent: "center" },
  done: { alignItems: "flex-start", gap: space.xs },
});
