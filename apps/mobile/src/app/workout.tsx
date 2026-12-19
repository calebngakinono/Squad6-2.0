import { router, Stack } from "expo-router";
import { useEffect, useRef } from "react";
import { Alert, Pressable, StyleSheet, View } from "react-native";
import { Badge, type BadgeTone } from "@/components/badge";
import { Button } from "@/components/button";
import { ButtonRow } from "@/components/button-row";
import { EmptyState } from "@/components/empty-state";
import { Notice } from "@/components/notice";
import { Screen } from "@/components/screen";
import { T } from "@/components/screen-text";
import { FinishTrail } from "@/features/goals/finish-trail";
import { activityInfo, formatDuration, stateOf } from "@/features/workout/machine";
import { ShareWorkoutButton } from "@/features/chat/share-workout-button";
import { Block, Lane, LaneGroup, MinuteLine } from "@/features/workout/lanes";
import { OutcomeCard } from "@/features/workout/outcome-card";
import { GymDock } from "@/features/strength/gym-dock";
import { StrengthSession } from "@/features/strength/strength-session";
import { useStrength } from "@/features/strength/store";
import { useSession } from "@/lib/session";
import { checkHealthEvidence, clearFinishedWorkout, connectAppleHealth, liveSeconds, transitionWorkout } from "@/features/workout/store";
import { useOutcome } from "@/features/workout/use-outcome";
import { useNow, useWorkout } from "@/features/workout/use-workout";
import { haptic } from "@/lib/haptics";
import { useTheme } from "@/theme/theme";
import { Icon } from "@/components/icon";
import { ResultCard } from "@/features/workout/result-card";
import { shareCardImage, type CardHandle } from "@/lib/share-image";
import type { SocialWorkoutCard } from "@squad-six/shared";
import { minTouch, radius, space, state as pressState } from "@/theme/tokens";

const STATE_BADGE: Record<string, { label: string; tone: BadgeTone }> = {
  active: { label: "Recording", tone: "success" },
  paused: { label: "Paused", tone: "warning" },
  finished: { label: "Finished", tone: "neutral" },
};

// The live workout, and its summary once finished. Glanceable mid-workout: the timer and the sets
// (Gym and Calisthenics), Pause and Finish in reach. Once
// finished, the result leads: the ring, the points, where the week stands, then the details.
export default function WorkoutScreen() {
  const { workout, server, pending, syncing, notice, metrics, health, score } = useWorkout();
  const state = workout ? stateOf(workout.events) : null;
  const now = useNow(state === "active");
  // What happened to the workout once it is on the server (read again while it is being scored).
  const finishedOnServer = state === "finished" && pending === 0 && server && server.state !== "active" && server.state !== "paused";
  const result = useOutcome(finishedOnServer ? server : null, score);
  const { session } = useSession();
  const { unit } = useStrength(session!.user.id);
  const t = useTheme();
  const cardRef = useRef<CardHandle>(null);

  // The "you did it" buzz, once, when a finished workout is safely on the server.
  const landed = state === "finished" && pending === 0;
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
  const title = workout.variant === "calisthenics" ? "Calisthenics" : info.label;
  const open = state === "active" || state === "paused";
  const synced = pending === 0;
  // After finishing, show the server's official active time once it has it.
  const seconds = !open && synced && server?.active_seconds != null ? server.active_seconds : liveSeconds(workout, now);

  const syncLabel = synced
    ? "Saved"
    : syncing
      ? "Saving…"
      : pending > 0
        ? `${pending} change${pending === 1 ? "" : "s"} saved on this phone, will sync when online`
        : "Saved";

  // A distance only when the server has one (an attached watch or app record), never measured here.
  const official = Object.fromEntries((metrics ?? []).map((m) => [m.metric, m.value]));
  const confirmed = metrics !== null;

  const badge = STATE_BADGE[state] ?? { label: "Discarded", tone: "danger" as const };
  const finished = !open && state === "finished";

  // The result card at the top of a finished workout: the same card a Social post shows, built only from
  // what the server decided (its active time, its outcome and points; a distance only from a confirmed
  // watch or app record).
  const outcome = result.outcome;
  const card: SocialWorkoutCard | null =
    finished && synced && server && outcome && outcome.kind !== "scoring" && outcome.kind !== "stuck"
      ? {
          activity: workout.activity,
          name: workout.variant === "calisthenics" ? "Calisthenics" : undefined,
          active_minutes: seconds / 60,
          local_date: localDate(server.started_at),
          outcome: outcome.kind === "counted" ? "counted" : outcome.kind === "unverified" ? "unverified" : "other",
          points: outcome.kind === "counted" ? outcome.points : 0,
          distance_m: confirmed && official.distance_m ? official.distance_m : undefined,
        }
      : null;
  const cardNote = outcome?.kind === "in_review" ? "In review, no points yet" : outcome?.kind === "unverified" ? undefined : "No points this time";

  // The card already leads with the time, so the time row only shows when there is no card.
  const measurements = !open && !card && (
    <LaneGroup>
      <Lane label="Active time" value={formatDuration(seconds)} source="Squad Six timer" big={!finished} count={finished} last />
    </LaneGroup>
  );

  const confirmDiscard = () =>
    Alert.alert("Discard this workout?", "It won't count. This can't be undone.", [
      { text: "Keep", style: "cancel" },
      { text: "Discard", style: "destructive", onPress: () => transitionWorkout("cancel") },
    ]);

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
    // One ground throughout (2026-12-10: the black "floodlit" result screen went; no black blocks in light).
    // While recording, the content stretches so the timer can sit in the middle of the screen.
    <Screen header footer={footer} contentStyle={open && !gym ? styles.stretch : undefined}>
      <Stack.Screen
        options={{
          headerShown: true,
          title,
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
            : open
              ? () => (
                  // Rare and destructive: a small icon up top, away from Pause and Finish, and it asks first.
                  <Pressable accessibilityRole="button" accessibilityLabel="Discard workout" onPress={confirmDiscard} hitSlop={space.sm} style={({ pressed }) => [styles.headerButton, pressed && { opacity: pressState.pressedOpacity }]}>
                    <Icon name="trash" size={20} color={t.color.text} />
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
        <View style={styles.live}>
          <View style={styles.status} accessible accessibilityLabel={state === "paused" ? "Paused" : "Recording"}>
            <View style={[styles.dot, { backgroundColor: state === "paused" ? t.color.textMuted : t.color.accent }]} />
            <T variant="label" tone={state === "paused" ? "textMuted" : "accent"}>
              {state === "paused" ? "Paused" : "Recording"}
            </T>
          </View>
          <T
            variant="timer"
            align="center"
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
          <T variant="heading" tone="textMuted" align="center">
            Active time
          </T>
          <View style={styles.minute}>
            <MinuteLine seconds={seconds} paused={state === "paused"} />
          </View>
          <T variant="caption" tone={synced ? "textMuted" : "warning"} align="center" accessibilityLiveRegion="polite">
            {syncLabel}
          </T>
        </View>
      ) : !finished ? (
        <View style={styles.done}>
          <Badge label={badge.label} tone={badge.tone} />
        </View>
      ) : null}

      {notice && <Notice message={notice} />}

      {card && (
        <View style={styles.resultTop}>
          <ResultCard card={card} cardRef={cardRef} note={cardNote} />
          <Button label="Share as image" variant="ghost" onPress={() => void shareCardImage(cardRef)} accessibilityHint="Opens the share sheet with this card as a picture" />
        </View>
      )}
      {finished && synced && result.outcome && (
        <OutcomeCard
          outcome={result.outcome}
          score={result.score}
          activity={workout.activity}
          healthConnected={health.connected}
          retry={() => void result.retry()}
          retrying={result.retrying}
          retryFailed={result.retryFailed}
          knownPlace={null}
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
                  ...(workout.variant === "calisthenics" ? { name: "Calisthenics" } : {}),
                  minutes: String(Math.round(seconds / 60)),
                  points: result.outcome?.kind === "counted" ? String(result.outcome.points) : "0",
                },
              })
            }
          />
        </>
      )}

      {info.sets && <StrengthSession workout={workout} open={open} running={state === "active"} />}

      {/* Rare and destructive, so it sits at the end of the page, away from Pause and Finish. */}
      {gym && <Button label="Discard workout" variant="destructiveGhost" onPress={confirmDiscard} />}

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
  );
}

const styles = StyleSheet.create({
  stretch: { flexGrow: 1 },
  // The timer in the middle of the screen, readable at arm's length mid-run.
  live: { flexGrow: 1, minHeight: 360, justifyContent: "center", alignItems: "stretch", gap: space.sm },
  status: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: space.xs },
  dot: { width: 10, height: 10, borderRadius: 5 },
  minute: { alignSelf: "center", width: "40%" },
  resultTop: { gap: space.xxs },
  // The one huge figure, readable at arm's length mid-run.
  timerFigure: { fontSize: 120, lineHeight: 120, letterSpacing: -1 },
  gymBar: { flexDirection: "row", alignItems: "center", gap: space.md },
  gymTime: { flex: 1, gap: space.xxs },
  gymTimer: { fontSize: 64, lineHeight: 64 },
  pause: { minHeight: minTouch + 8, paddingHorizontal: space.lg, borderRadius: radius.bar, borderCurve: "continuous", alignItems: "center", justifyContent: "center" },
  headerButton: { minHeight: minTouch, minWidth: minTouch, alignItems: "center", justifyContent: "center" },
  done: { alignItems: "flex-start", gap: space.xs },
});

/** The workout's day on this phone's calendar, "2026-12-10", from when it started. */
function localDate(iso: string): string {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
