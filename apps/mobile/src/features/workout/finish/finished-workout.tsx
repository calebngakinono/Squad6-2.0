import { seasonTypeOf } from "@squad-six/shared";
import { router, Stack } from "expo-router";
import { useEffect, useEffectEvent, useState } from "react";
import { AccessibilityInfo, StyleSheet, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button } from "@/components/button";
import { ButtonRow } from "@/components/button-row";
import { Enter } from "@/components/enter";
import { Facts, type Fact } from "@/components/facts";
import { Loading } from "@/components/loading";
import { Notice } from "@/components/notice";
import { PictureStatusBar } from "@/components/picture-status-bar";
import { Screen } from "@/components/screen";
import { T } from "@/components/screen-text";
import { SquadRoster } from "@/components/squad-roster";
import { NewAwards } from "@/features/achievements/new-awards";
import { timeFact, whenLine } from "@/features/history/log";
import { shareCard } from "@/features/history/share-card";
import { ShareSheet } from "@/features/history/share-sheet";
import { rosterToday } from "@/features/home/presentation";
import { SectionLink, WeeklyGoal } from "@/features/home/sections";
import { useAvatarPaths } from "@/features/photos/avatars";
import { WorkoutPlaceRow } from "@/features/places/workout-place";
import { SquadAvatar } from "@/features/squads/squad-photo";
import { saveAsRoutine } from "@/features/strength/actions";
import { finishedName } from "@/features/strength/history";
import { doneCount, donePart } from "@/features/strength/plan";
import { bestsFrom, sessionRecords } from "@/features/strength/records";
import { WEEKDAY_LABEL } from "@/features/strength/schedule";
import { useStrength } from "@/features/strength/store";
import { historyKey } from "@/features/strength/templates";
import { useGymToday } from "@/features/strength/today";
import { WhatYouDid } from "@/features/strength/what-you-did";
import { haptic } from "@/lib/haptics";
import { useSession } from "@/lib/session";
import { openTab } from "@/lib/tab-link";
import { deviceToday } from "@/lib/today";
import { pictureHeader } from "@/theme/navigation";
import { useTheme } from "@/theme/theme";
import { layout, size, space } from "@/theme/tokens";
import { activityInfo } from "../machine";
import { Measured } from "../measured";
import { OutcomeCard } from "../outcome-card";
import { clearFinishedWorkout, currentPlan, liveSeconds, type LocalWorkout } from "../store";
import { useOutcome } from "../use-outcome";
import { useWorkout } from "../use-workout";
import { Dawn, DAWN, useOpening } from "./dawn";
import { HealthRecord } from "./health";
import { dayAdded, squadTodayLine } from "./lines";
import { useAfter } from "./use-after";

const NAV = 44;
/** The picture and what the workout was: the views before the first section. */
const HEAD = 2;
/** Finished this recently, the page is the end of the workout and not a look back at it. */
const JUST_NOW = 8000;
/** Longer than this nobody waits for the rest of the page: what this phone knows shows without it. */
const PATIENCE = 5000;
/** This much of a new print has to be in sight before its colors come. */
const PEEK = 150;
const AWAY = 12;

type Props = {
  workout: LocalWorkout;
  showing: ReturnType<typeof useWorkout>;
  /** Leaves the screen after doing this. */
  onLeave: (first: () => void) => void;
};

// A gym workout that was just finished: what it was, what it earned, and what it did for the week and the squad. Then how
// its points add up, what was done in it and what was measured. Everything about points comes from the server.
export function FinishedWorkout({ workout, showing, onLeave }: Props) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { width, height, fontScale } = useWindowDimensions();
  const { session } = useSession();
  const userId = session!.user.id;
  const { server, pending, offline, notice, metrics, health, score } = showing;
  const strength = useStrength(userId);
  const gym = useGymToday(userId);
  const { unit } = strength;
  const [away, setAway] = useState(false);
  const [past, setPast] = useState(false);
  const [sharing, setSharing] = useState(false);
  const startedAt = workout.events[0].at;
  const endedAt = workout.events.at(-1)!.at;
  const [fresh] = useState(() => Date.now() - endedAt < JUST_NOW);
  const [today] = useState(() => deviceToday());
  const opening = useOpening(fresh);
  const { step } = opening;
  // "Done" stood in the sky long enough to be read.
  const said = step === "points" || step === "page";

  const saved = pending === 0 && !!server && !["active", "paused"].includes(server.state);
  const result = useOutcome(saved ? server : null, score ?? undefined);
  const { outcome } = result;
  const waiting = outcome?.kind === "scoring";
  const after = useAfter(userId, saved ? server : null, waiting);
  // A watch's record can raise the score after the first read of it.
  const reread = useEffectEvent(() => void result.refresh());
  const matched = health.status === "attached";
  useEffect(() => {
    if (matched) reread();
  }, [matched]);

  const [late, setLate] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setLate(true), PATIENCE);
    return () => clearTimeout(timer);
  }, []);
  const waits = !saved && !offline && !late;
  const ready = step === "page" && !waits && (!saved || late || (!!after && !!outcome && !waiting));

  // Left running for half a day, or turned down in a review: nothing to celebrate.
  const dark = outcome?.kind === "expired" || outcome?.kind === "rejected";
  const points = outcome?.kind === "counted" && said ? outcome.points : null;
  const land = useEffectEvent(() => {
    if (!fresh || dark) return;
    haptic.success();
    AccessibilityInfo.announceForAccessibility(points === null ? "Workout saved" : `Workout done. ${points} points.`);
  });
  const landed = saved && !!outcome && !waiting && said;
  useEffect(() => {
    if (landed) land();
  }, [landed]);

  const done = donePart(currentPlan(workout));
  const plan = { ...done, title: finishedName(done) };
  const { label, sets: lifted } = activityInfo(workout.activity);
  const name = lifted ? plan.title : label;
  const seconds = saved && server.active_seconds != null ? server.active_seconds : liveSeconds(workout, endedAt);
  const day = after?.history?.find((w) => w.id === server?.id)?.local_date ?? deviceToday(new Date(startedAt));
  // Compared with every workout before this one, which may be in what the server sent already.
  const bests = bestsFrom(strength.workouts, server?.id ?? null);
  const exercises = plan.items.map((i) => ({ name: i.name, sets: i.sets, record: strength.complete ? [...sessionRecords(i, bests.get(historyKey(i.name))).values()][0] : undefined }));
  const count = { exercises: plan.items.length, sets: plan.items.reduce((n, i) => n + i.sets.length, 0), bests: exercises.filter((e) => e.record).length };
  const of = (n: number, word: string): Fact => ({ value: `${n}`, label: n === 1 ? word : `${word}s` });
  const facts: Fact[] = [
    timeFact(seconds),
    ...(count.sets > 0 ? [of(count.exercises, "exercise"), of(count.sets, "set")] : []),
    ...(count.bests > 0 ? [{ ...of(count.bests, "new best"), tone: "achievement" as const }] : []),
  ];
  const shared = saved ? shareCard({ activity: workout.activity, activity_name: workout.variant === "calisthenics" ? "Calisthenics" : null, active_seconds: seconds, local_date: day }, outcome) : null;

  const squad = after?.squad ?? null;
  const avatars = useAvatarPaths(squad?.members.map((m) => m.userId) ?? []);
  const { roster, trained } = rosterToday(squad?.members ?? [], { userId, avatars, activity: after?.activity ?? null, today: day, state: "finished" });
  // Said about the day it was: a workout that ended after midnight, or a page opened the next morning, isn't about today.
  const together = after?.activity && day === today ? squadTodayLine(trained, roster.length) : null;
  const next = gym?.day.kind === "done" && gym.plan && gym.day.nextWeekday !== null ? `Next on ${WEEKDAY_LABEL[gym.day.nextWeekday]}: ${gym.plan.title}` : null;

  const top = insets.top + NAV;
  const tall = top + Math.round(Math.min(DAWN, height * 0.362));
  // New prints wait for someone to see them before their colors come.
  const [printsAt, setPrintsAt] = useState<number | null>(null);
  const [scrolled, setScrolled] = useState(0);
  const reach = height - insets.bottom - size.control - 2 * space.md - PEEK;
  const seen = printsAt !== null && scrolled + reach > printsAt;

  const outcomeCard = outcome ? (
    <OutcomeCard
      outcome={outcome}
      score={result.score}
      activity={workout.activity}
      healthConnected={health.connected}
      retry={() => void result.retry()}
      retrying={result.retrying}
      retryFailed={result.retryFailed}
    />
  ) : saved ? (
    <Loading line label="Scoring your workout" />
  ) : null;
  const leave = (
    <Button
      // It is safe on this phone and keeps uploading. The phone lets go of it once everything has reached the server.
      label={saved ? "Done" : "Back to home"}
      accessibilityHint={saved ? undefined : "The workout keeps uploading in the background"}
      onPress={() => onLeave(clearFinishedWorkout)}
    />
  );

  const sections = !ready
    ? []
    : [
        !saved ? (
          <View style={styles.words}>
            <T variant="heading" accessibilityRole="header">
              Saved on this phone
            </T>
            <T tone="textSecondary">It uploads as soon as you&apos;re back online. You can leave this screen.</T>
          </View>
        ) : null,
        points === null ? outcomeCard : null,
        after && after.awards.length > 0 ? (
          <View onLayout={(e) => setPrintsAt(e.nativeEvent.layout.y)}>
            <NewAwards awards={after.awards} squad={squad?.name} seen={seen} />
          </View>
        ) : null,
        after?.me ? (
          <View style={styles.words}>
            <WeeklyGoal me={after.me} history={after.history} progress={after.progress} today={today} landed={fresh && after.history && server ? dayAdded(after.history, server.id) : null} />
            {next ? (
              <T variant="small" tone="textSecondary">
                {next}
              </T>
            ) : null}
          </View>
        ) : null,
        squad ? (
          <View style={styles.words}>
            <SectionLink
              title={squad.name}
              leading={<SquadAvatar squadId={squad.id} name={squad.name} size={40} />}
              value={after!.squadPoints > 0 ? `+${after!.squadPoints.toLocaleString("en-US")} points` : undefined}
              emphasis
              onPress={() => openTab("/squad")}
            />
            <SquadRoster
              members={roster.map((p) => (p.mine ? { ...p, landed: fresh } : p))}
              onMember={(p) => (p.mine ? router.push("/profile") : router.push({ pathname: "/athlete/[id]", params: { id: p.id } }))}
              onOpenSeat={() => openTab("/squad?view=members")}
            />
            {together ? (
              <T variant="small" tone="textSecondary">
                {together}
              </T>
            ) : null}
          </View>
        ) : after?.home ? (
          <View style={styles.words}>
            <SectionLink title="Find your squad" onPress={() => openTab("/squad")} />
            <T variant="small" tone="textSecondary">
              Train with up to five teammates. Every workout counts for all of you.
            </T>
          </View>
        ) : null,
        points === null ? null : outcomeCard,
        exercises.length > 0 ? <WhatYouDid exercises={exercises} unit={unit} action={{ label: "Save as routine", onPress: () => saveAsRoutine(plan) }} /> : null,
        saved ? (
          <View style={styles.measured}>
            <Measured seconds={seconds} metrics={metrics ?? []} app={health.attached?.source_name ?? null} />
            {health.available ? <HealthRecord health={health} /> : null}
          </View>
        ) : null,
        saved ? <WorkoutPlaceRow sessionId={server.id} /> : null,
      ];

  return (
    <Screen
      header="picture"
      // With a slow connection the sections arrive one after another. Once the picture has gone by, that doesn't move the page.
      steadyFrom={past ? HEAD : undefined}
      onScroll={({ nativeEvent: { contentOffset } }) => {
        setAway(contentOffset.y > AWAY);
        setPast(contentOffset.y > tall - top);
        if (!seen) setScrolled(contentOffset.y);
      }}
      footer={
        shared ? (
          <ButtonRow>
            <Button label="Share" icon="square.and.arrow.up" variant="secondary" onPress={() => setSharing(true)} />
            {leave}
          </ButtonRow>
        ) : (
          leave
        )
      }
    >
      <Stack.Screen options={{ ...pictureHeader(t, past), title: past ? name : "", headerTitle: undefined, headerRight: undefined }} />
      <PictureStatusBar past={past} />
      <View style={styles.picture} collapsable={false}>
        <Dawn
          {...{ width, height: tall, top, points, opening, dark, away }}
          climbs={plan.items.map((i) => ({ sets: i.sets.length, done: doneCount(i) }))}
          season={seasonTypeOf(day)}
        />
      </View>
      <View style={styles.head} collapsable={false}>
        <View>
          <T variant={name.length > 17 || width < layout.compactWidth || fontScale > layout.largeText ? "workoutCompact" : "workoutTitle"} accessibilityRole="header">
            {name}
          </T>
          <T variant="small" tone="textSecondary">
            {whenLine(server?.started_at ?? new Date(startedAt).toISOString(), "short")}
          </T>
        </View>
        <Facts facts={facts} arrange="scoreboard" label={facts.map((f) => f.spoken ?? `${f.value} ${f.label}`).join(", ")} />
      </View>
      {notice ? <Notice message={notice} /> : null}
      {ready || step !== "page" ? null : <Loading line label={saved ? "Scoring your workout" : "Saving your workout"} />}
      {sections.map((section, k) => (section ? <Enter key={k} index={k}>{section}</Enter> : null))}
      {sharing && shared && server ? (
        <ShareSheet card={shared} done={{ sets: plan.items.map((i) => i.sets.length), bests: count.bests }} name={name} sessionId={server.id} onDismiss={() => setSharing(false)} />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  picture: { marginHorizontal: -layout.gutter },
  head: { gap: space.md },
  words: { gap: space.sm },
  measured: { gap: space.md },
});
