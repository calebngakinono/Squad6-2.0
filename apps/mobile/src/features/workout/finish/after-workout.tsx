import type { MyWorkout, WorkoutScore } from "@squad-six/shared";
import { router, Stack } from "expo-router";
import { useEffect, useEffectEvent, useState, type ReactNode } from "react";
import { AccessibilityInfo, StyleSheet, useWindowDimensions, View } from "react-native";
import Animated, { FadeIn, FadeOut } from "react-native-reanimated";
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
import { whenLine } from "@/features/history/log";
import { openShare } from "@/features/history/share";
import { shareCard, type Done } from "@/features/history/share-card";
import { rosterToday } from "@/features/home/presentation";
import { SectionLink, WeeklyGoal } from "@/features/home/sections";
import { useAvatarPaths } from "@/features/photos/avatars";
import { WorkoutPlaceRow } from "@/features/places/workout-place";
import { SquadAvatar } from "@/features/squads/squad-photo";
import { WEEKDAY_LABEL } from "@/features/strength/schedule";
import { useGymToday } from "@/features/strength/today";
import { haptic } from "@/lib/haptics";
import { useSession } from "@/lib/session";
import { openTab } from "@/lib/tab-link";
import { deviceToday } from "@/lib/today";
import { pictureHeader } from "@/theme/navigation";
import { useTheme } from "@/theme/theme";
import { layout, motion, size, space } from "@/theme/tokens";
import type { Climb } from "../mountains";
import { OutcomeCard } from "../outcome-card";
import { useOutcome } from "../use-outcome";
import { Dawn, DAWN, SAID, useOpening } from "./dawn";
import { dayAdded, squadTodayLine, weekOf } from "./lines";
import { useAfter } from "./use-after";

const NAV = 44;
/** The picture and what the workout was: the views before the first section. */
const HEAD = 2;
/** Longer than this nobody waits for the rest of the page: what this phone knows shows without it. */
const PATIENCE = 5000;
/** This much of a new print has to be in sight before its colors come. */
const PEEK = 150;
const AWAY = 12;

type Props = {
  /** The workout as this phone knows it. */
  workout: {
    activity: string;
    /** What a health app calls it, if it came from there ("Basketball"). */
    activityName: string | null;
    name: string;
    startedAt: string;
    seconds: number;
    facts: readonly Fact[];
    /** One for each exercise. A workout without any stands in its season's place. */
    climbs: readonly Climb[];
    /** The app that recorded it, for one that came from Apple Health. */
    from?: string;
  };
  /** As the server has it. Null until it does. */
  server: Pick<MyWorkout, "id" | "state" | "started_at" | "ended_at"> | null;
  /** Its score, if that has been read already. */
  score?: WorkoutScore | null;
  /** Finished or added a moment ago: this is the end of the workout, and not a look back at it. */
  fresh: boolean;
  /** The server can't be reached: what this phone knows shows without waiting. */
  offline?: boolean;
  /** Before the workout is kept: what is asked, and the answers. The picture lies in the dark until then. */
  question?: { words: ReactNode; answers: ReactNode } | null;
  notice?: string | null;
  /** In place of the server's part, for one it doesn't have yet. */
  unsaved?: ReactNode;
  /** What was done in it, exercise by exercise. */
  did?: ReactNode;
  measured: ReactNode;
  /** What to do about one that nothing verified, in place of the usual tips. */
  help?: ReactNode;
  /** For the picture to share: how many sets each exercise had, and how many new bests. */
  done?: Done;
  healthConnected: boolean;
  /** A health record was matched to it: that can raise its score. */
  matched?: boolean;
  leave: { label: string; hint?: string; onPress: () => void };
};

// The end of a workout: what it was, what it earned, and what it did for the week and the squad. Then how its points add up,
// what was done in it and what was measured. Everything about points comes from the server.
export function AfterWorkout({ workout, server, score, fresh, offline = false, question = null, notice, unsaved, did, measured, help, done = {}, healthConnected, matched = false, leave }: Props) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { width, height, fontScale } = useWindowDimensions();
  const { session } = useSession();
  const userId = session!.user.id;
  const gym = useGymToday(userId);
  const [away, setAway] = useState(false);
  const [past, setPast] = useState(false);
  const [today] = useState(() => deviceToday());
  const kept = !question;
  const opening = useOpening(fresh, kept);
  const { step } = opening;
  // "Done" stood in the sky long enough to be read.
  const said = step === "points" || step === "page";

  // The answer to a question was where the way out is going to be: it waits until a second tap can't land on it.
  const [asked] = useState(!kept);
  const [left, setLeft] = useState(false);
  useEffect(() => {
    if (!asked || !kept) return;
    const timer = setTimeout(() => setLeft(true), SAID);
    return () => clearTimeout(timer);
  }, [asked, kept]);

  const saved = !!server;
  const result = useOutcome(server, score ?? undefined);
  const { outcome } = result;
  const waiting = outcome?.kind === "scoring";
  const after = useAfter(userId, server, waiting);
  // A watch's record can raise the score after the first read of it.
  const reread = useEffectEvent(() => void result.refresh());
  useEffect(() => {
    if (matched) reread();
  }, [matched]);

  const [late, setLate] = useState(false);
  useEffect(() => {
    if (!kept) return;
    const timer = setTimeout(() => setLate(true), PATIENCE);
    return () => clearTimeout(timer);
  }, [kept]);
  const waits = !saved && !offline && !late;
  const ready = kept && step === "page" && !waits && (!saved || late || (!!after && !!outcome && !waiting));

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

  const { name, facts, climbs, from } = workout;
  const day = after?.history?.find((w) => w.id === server?.id)?.local_date ?? deviceToday(new Date(workout.startedAt));
  const shared = saved ? shareCard({ activity: workout.activity, activity_name: workout.activityName, active_seconds: workout.seconds, local_date: day }, outcome) : null;

  const squad = after?.squad ?? null;
  const avatars = useAvatarPaths(squad?.members.map((m) => m.userId) ?? []);
  const { roster, trained } = rosterToday(squad?.members ?? [], { userId, avatars, activity: after?.activity ?? null, today: day, state: "finished" });
  // Said about the day it was: a workout that ended after midnight, or a page opened the next morning, isn't about today.
  const together = after?.activity && day === today ? squadTodayLine(trained, roster.length) : null;
  const week = after?.me ? weekOf(after.me, after.history, day) : null;
  // One that was added days later says nothing about who trains today, or about what comes next.
  const older = !!from && day !== today;
  const next = !older && gym?.day.kind === "done" && gym.plan && gym.day.nextWeekday !== null ? `Next on ${WEEKDAY_LABEL[gym.day.nextWeekday]}: ${gym.plan.title}` : null;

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
      imported={!!from}
      lastWeek={!!week && week !== after?.me}
      help={help}
      healthConnected={healthConnected}
      retry={() => void result.retry()}
      retrying={result.retrying}
      retryFailed={result.retryFailed}
    />
  ) : saved ? (
    <Loading line label="Scoring your workout" />
  ) : null;
  const wayOut = <Button label={leave.label} accessibilityHint={leave.hint} onPress={leave.onPress} />;
  const actions =
    shared && server ? (
      <ButtonRow>
        <Button label="Share" icon="square.and.arrow.up" variant="secondary" onPress={() => openShare({ card: shared, done, name, sessionId: server.id })} />
        {wayOut}
      </ButtonRow>
    ) : (
      wayOut
    );

  const sections = !ready
    ? []
    : [
        saved ? null : unsaved,
        points === null ? outcomeCard : null,
        after && after.awards.length > 0 ? (
          <View onLayout={(e) => setPrintsAt(e.nativeEvent.layout.y)}>
            <NewAwards awards={after.awards} squad={squad?.name} seen={seen} />
          </View>
        ) : null,
        after && week ? (
          <View style={styles.words}>
            <WeeklyGoal me={week} history={after.history} progress={after.progress} today={today} landed={fresh && after.history && server ? dayAdded(after.history, server.id) : null} />
            {next ? (
              <T variant="small" tone="textSecondary">
                {next}
              </T>
            ) : null}
          </View>
        ) : null,
        squad && (!older || after!.squadPoints > 0) ? (
          <View style={styles.words}>
            <SectionLink
              title={squad.name}
              leading={<SquadAvatar squadId={squad.id} name={squad.name} size={40} />}
              value={after!.squadPoints > 0 ? `+${after!.squadPoints.toLocaleString("en-US")} points` : undefined}
              emphasis
              onPress={() => openTab("/squad")}
            />
            {older ? null : (
              <SquadRoster
                members={roster.map((p) => (p.mine ? { ...p, landed: fresh } : p))}
                onMember={(p) => (p.mine ? router.push("/profile") : router.push({ pathname: "/athlete/[id]", params: { id: p.id } }))}
                onOpenSeat={() => openTab("/squad?view=members")}
              />
            )}
            {together ? (
              <T variant="small" tone="textSecondary">
                {together}
              </T>
            ) : null}
          </View>
        ) : after?.home && !squad ? (
          <View style={styles.words}>
            <SectionLink title="Find your squad" onPress={() => openTab("/squad")} />
            <T variant="small" tone="textSecondary">
              Train with up to five teammates. Every workout counts for all of you.
            </T>
          </View>
        ) : null,
        points === null ? null : outcomeCard,
        did,
        saved ? measured : null,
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
      footer={question ? question.answers : !asked ? actions : left ? <Animated.View entering={FadeIn.duration(motion.duration.slow)}>{actions}</Animated.View> : null}
    >
      <Stack.Screen options={{ ...pictureHeader(t, past), title: past ? name : "", headerTitle: undefined, headerRight: undefined }} />
      <PictureStatusBar past={past} />
      <View style={styles.picture} collapsable={false}>
        <Dawn {...{ width, height: tall, top, climbs, day, points, opening, dark, away }} />
      </View>
      <View style={styles.head} collapsable={false}>
        <View>
          <T variant={name.length > 17 || width < layout.compactWidth || fontScale > layout.largeText ? "workoutCompact" : "workoutTitle"} accessibilityRole="header">
            {name}
          </T>
          <T variant="small" tone="textSecondary">
            {whenLine(server?.started_at ?? workout.startedAt, "short")}
          </T>
          {from ? (
            <T variant="small" tone="textSecondary">
              {`From ${from}, through Apple Health`}
            </T>
          ) : null}
        </View>
        <Facts facts={facts} arrange="scoreboard" label={facts.map((f) => f.spoken ?? `${f.value} ${f.label}`).join(", ")} />
      </View>
      {question ? <Animated.View exiting={FadeOut.duration(motion.duration.fast)}>{question.words}</Animated.View> : null}
      {notice ? <Notice message={notice} /> : null}
      {ready || step !== "page" ? null : <Loading line label={saved ? "Scoring your workout" : "Saving your workout"} />}
      {sections.map((section, k) => (section ? <Enter key={k} index={k}>{section}</Enter> : null))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  picture: { marginHorizontal: -layout.gutter },
  head: { gap: space.md },
  words: { gap: space.sm },
});
