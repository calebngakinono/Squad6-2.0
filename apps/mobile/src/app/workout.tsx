import { router, Stack } from "expo-router";
import { useEffect, useRef } from "react";
import { Alert, StyleSheet, View } from "react-native";
import { Badge, type BadgeTone } from "@/components/badge";
import { Button } from "@/components/button";
import { ButtonRow } from "@/components/button-row";
import { EmptyState } from "@/components/empty-state";
import { IconButton } from "@/components/icon-button";
import { Notice } from "@/components/notice";
import { Screen } from "@/components/screen";
import { T } from "@/components/screen-text";
import { FinishTrail } from "@/features/goals/finish-trail";
import { activityInfo, formatDuration, stateOf } from "@/features/workout/machine";
import { ShareWorkoutButton } from "@/features/chat/share-workout-button";
import { Block, Lane, LaneGroup } from "@/features/workout/lanes";
import { OutcomeCard } from "@/features/workout/outcome-card";
import { LiveWorkout } from "@/features/strength/live/live-workout";
import { StrengthSession } from "@/features/strength/strength-session";
import { checkHealthEvidence, clearFinishedWorkout, connectAppleHealth, liveSeconds, transitionWorkout } from "@/features/workout/store";
import { useOutcome } from "@/features/workout/use-outcome";
import { useNow, useWorkout } from "@/features/workout/use-workout";
import { haptic } from "@/lib/haptics";
import { ResultCard } from "@/features/workout/result-card";
import { shareCardImage, type CardHandle } from "@/lib/share-image";
import type { SocialWorkoutCard } from "@squad-six/shared";
import { plainHeader } from "@/theme/navigation";
import { useTheme } from "@/theme/theme";
import { space } from "@/theme/tokens";

const STATE_BADGE: Record<string, { label: string; tone: BadgeTone }> = {
  active: { label: "Recording", tone: "success" },
  paused: { label: "Paused", tone: "warning" },
  finished: { label: "Finished", tone: "neutral" },
};

// The live workout, and its summary once finished: the result leads, the ring, the points, where the week stands, then the
// details. In the gym that is a screen of its own (LiveWorkout). Anything else can only be one that another phone started,
// before those came from health records: its time, Pause and Finish.
export default function WorkoutScreen() {
  const { workout, server, pending, offline, notice, metrics, health, score } = useWorkout();
  const state = workout ? stateOf(workout.events) : null;
  const now = useNow(state === "active");
  // What happened to the workout once it is on the server (read again while it is being scored).
  const finishedOnServer = state === "finished" && pending === 0 && server && server.state !== "active" && server.state !== "paused";
  const result = useOutcome(finishedOnServer ? server : null, score);
  const cardRef = useRef<CardHandle>(null);
  const t = useTheme();

  // The "you did it" buzz, once, when a finished workout is safely on the server.
  const landed = state === "finished" && pending === 0;
  useEffect(() => {
    if (landed) haptic.success();
  }, [landed]);

  if (!workout || !state) {
    return (
      <Screen header>
        <Stack.Screen options={{ ...plainHeader(t), title: "Workout" }} />
        <EmptyState
          title="No workout in progress"
          message="Start one from Home."
          action={{ label: "Back", onPress: () => router.back() }}
        />
      </Screen>
    );
  }

  const info = activityInfo(workout.activity);
  if (info.sets && (state === "active" || state === "paused")) return <LiveWorkout workout={workout} />;
  const title = workout.variant === "calisthenics" ? "Calisthenics" : info.label;
  const open = state === "active" || state === "paused";
  const synced = pending === 0;
  // After finishing, show the server's official active time once it has it.
  const seconds = !open && synced && server?.active_seconds != null ? server.active_seconds : liveSeconds(workout, now);

  const syncLabel = synced ? "Saved" : offline ? `${pending} change${pending === 1 ? "" : "s"} saved on this phone, will sync when online` : "Saving…";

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
  const footer = open ? (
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
    <Screen header footer={footer} contentStyle={open ? styles.stretch : undefined}>
      <Stack.Screen
        options={{
          ...plainHeader(t),
          title,
          // Rare and destructive: a small icon up top, away from Pause and Finish, and it asks first.
          headerRight: open ? () => <IconButton icon="trash" label="Discard workout" onPress={confirmDiscard} /> : undefined,
        }}
      />

      {open ? (
        <View style={styles.live}>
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
          <T variant="heading" tone={state === "paused" ? "warning" : "textMuted"} align="center">
            {state === "paused" ? "Paused" : "Active time"}
          </T>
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

      {info.sets && <StrengthSession workout={workout} />}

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
                each time you open the app for the next 7 days.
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
  resultTop: { gap: space.xxs },
  // The one huge figure, readable at arm's length mid-run.
  timerFigure: { fontSize: 120, lineHeight: 120, letterSpacing: -1 },
  done: { alignItems: "flex-start", gap: space.xs },
});

/** The workout's day on this phone's calendar, "2026-12-10", from when it started. */
function localDate(iso: string): string {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
