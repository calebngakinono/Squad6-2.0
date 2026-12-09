import { SEP } from "@squad-six/shared";
import { router, useFocusEffect } from "expo-router";
import { setStatusBarStyle } from "expo-status-bar";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Alert, Pressable, RefreshControl, Share, StyleSheet, useWindowDimensions, View } from "react-native";
import { Button } from "@/components/button";
import { Card } from "@/components/card";
import { Enter } from "@/components/enter";
import { ListRow } from "@/components/list-row";
import { Loading } from "@/components/loading";
import { Notice } from "@/components/notice";
import { Screen } from "@/components/screen";
import { T } from "@/components/screen-text";
import { useSession } from "@/lib/session";
import { takeRouteAfterOnboarding } from "@/features/onboarding/next-route";
import { readPendingInvite } from "@/features/squads/pending-invite";
import { loadWeekGoals } from "@/features/goals/api";
import type { MyWorkout, Progress, SquadActivityRow, WeekGoalRow } from "@squad-six/shared";
import { loadSquadHome, squadApi, type SquadHome } from "@/features/squads/api";
import { squadErrorMessage } from "@/features/squads/errors";
import { inviteMessage } from "@/features/squads/invite";
import { loadMyProgress } from "@/features/progress/api";
import { formatPoints, seasonYears } from "@/features/standings/view";
import { ACTIVITIES, activityInfo, stateOf, type Activity } from "@/features/workout/machine";
import { loadMyWorkouts, loadSquadActivity } from "@/features/history/api";
import { activityLabel, dayLabel, outcomeLabel } from "@/features/history/view";
import { loadAthleteStandings, loadSquadStandings } from "@/features/standings/api";
import { hydrateWorkout, startWorkout } from "@/features/workout/store";
import { canPlan } from "@/features/guide/templates";
import { useGuideMemory } from "@/features/guide/store";
import { NO_CHOICE, quickTitle, startQuick } from "@/features/workout/quick-start";
import { QUICK_START } from "@/features/workout/session-setup";
import { DetectedWorkouts } from "@/features/workout/import/detected-card";
import { syncImports, usePendingImports } from "@/features/workout/import/store";
import { useWorkout } from "@/features/workout/use-workout";
import { SquadPanel } from "@/features/squads/squad-panel";
import { PressScale } from "@/components/press-scale";
import { Avatar } from "@/components/avatar";
import { useAvatarPaths } from "@/features/photos/avatars";
import { initials } from "@/features/goals/view";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { layout, palette, space } from "@/theme/tokens";
import { Field, useTheme } from "@/theme/theme";
import { Photo } from "@/components/photo";
import { HERO_PHOTOS } from "@/theme/photos";
import { loadErrorMessage } from "@/lib/errors";
import { Chalk, Lanes, SeasonOval, StatRule, TrackAction, TrackHeading, useInk } from "@/features/home/track";
import { headline, lanes, SEASON_WEEKS, seasonWeek } from "@/features/home/track-view";

// Home tab: the track (see .impeccable/surfaces/src-app-tabs-index-tsx.md). At the top, on a floodlit black
// header in either appearance: my week in one sentence, the season as a lap of the oval with my and my squad's
// ranks, and the squad's week as lanes. Below it, on the everyday ground (light or dark): anything waiting on
// me, then what teammates did lately. Reading stays off the black (eye strain, 2026-12-08). The one main action
// (start or return to a workout) is the bar at the bottom, in thumb reach. Nothing here is drawn from data
// the app does not have: lanes show days trained against each athlete's own goal.
export default function HomeScreen() {
  const { session } = useSession();
  const userId = session!.user.id;
  const guide = useGuideMemory(userId);
  const { width } = useWindowDimensions();
  const [home, setHome] = useState<SquadHome | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const insets = useSafeAreaInsets();
  // How tall the floodlit header is, and whether the status bar is currently white over it.
  const [headerHeight, setHeaderHeight] = useState(0);
  const statusLight = useRef(true);
  const season = seasonYears(new Date())[0];
  const week = seasonWeek(new Date());
  // My own season (points, workouts, goal streak, last 12 weeks); null until loaded or if it failed.
  const [progress, setProgress] = useState<Progress | null>(null);
  // This week's goal progress for me and my squad (null while loading).
  const [goals, setGoals] = useState<WeekGoalRow[] | null>(null);
  const [goalsError, setGoalsError] = useState<string | null>(null);
  // The activity of my most recent workout, for the one-tap "again" button.
  const [lastActivity, setLastActivity] = useState<Activity | null>(null);
  const { workout } = useWorkout();
  // Workouts other apps saved to Apple Health, waiting to be added.
  const detected = usePendingImports(userId);
  // Teammates' latest workouts (summaries from squad_activity) and my squad's place in its city.
  const [lately, setLately] = useState<SquadActivityRow[] | null>(null);
  const [squadRank, setSquadRank] = useState<{ rank: number; city: string } | null>(null);
  // My own place on the People board in my city: points count for everyone, squad or not.
  const [myRank, setMyRank] = useState<{ rank: number; city: string } | null>(null);
  // My latest workouts, shown on Home when I have no squad (with a squad, teammates' come instead).
  const [myRecent, setMyRecent] = useState<MyWorkout[] | null>(null);
  const teammates = (lately ?? []).filter((r) => !r.is_me).slice(0, LATELY_ROWS);
  const avatars = useAvatarPaths([userId]);
  const myAvatar = avatars[userId] ?? null;
  const workoutState = workout ? stateOf(workout.events) : null;

  const loadGoals = useCallback(async () => {
    try {
      setGoals(await loadWeekGoals());
      setGoalsError(null);
    } catch (e) {
      setGoalsError(loadErrorMessage("this week", e));
    }
  }, []);

  const load = useCallback(async () => {
    void loadGoals();
    loadMyWorkouts(LATELY_ROWS)
      .then((rows) => {
        setMyRecent(rows);
        const last = rows[0];
        setLastActivity(ACTIVITIES.find((a) => a.value === last?.activity && a.value !== "other")?.value ?? null);
      })
      .catch(() => setMyRecent(null));
    loadAthleteStandings(season, "city")
      .then((rows) => {
        const me = rows.find((r) => r.is_me);
        setMyRank(me?.rank && me.city ? { rank: me.rank, city: me.city } : null);
      })
      .catch(() => setMyRank(null));
    loadSquadActivity(7)
      .then(setLately)
      .catch(() => setLately(null));
    loadSquadStandings(season, "city")
      .then((rows) => {
        const mine = rows.find((r) => r.is_mine);
        setSquadRank(mine?.rank ? { rank: mine.rank, city: mine.city } : null);
      })
      .catch(() => setSquadRank(null));
    try {
      setHome(await loadSquadHome(userId));
      setLoadError(null);
      setProgress(await loadMyProgress(season).catch(() => null));
    } catch (e) {
      setLoadError(loadErrorMessage("your squad", e));
    }
  }, [userId, season, loadGoals]);

  // Straight after onboarding or sign-in: an invite link that opened the app comes first (its code
  // was saved before the account existed); otherwise Join or Start a squad if that's what they chose.
  useEffect(() => {
    const next = takeRouteAfterOnboarding();
    readPendingInvite().then((code) => {
      if (code) router.push({ pathname: "/join", params: { code } });
      else if (next === "/join" || next === "/create-squad") router.push(next);
    });
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
      // White clock and battery over the floodlit header; below it they follow the appearance.
      setStatusBarStyle(statusLight.current ? "light" : "auto", true);
      // Brings back a workout that was running when the app was closed (saved on the phone or open on the server).
      hydrateWorkout(userId);
      void syncImports(userId);
      return () => setStatusBarStyle("auto", true);
    }, [load, userId]),
  );

  // Runs a squad action, shows a friendly error if the server refuses, then reloads.
  function act(fn: () => Promise<unknown>) {
    setBusy(true);
    fn()
      .catch((e) => Alert.alert("Couldn't do that", squadErrorMessage(e)))
      .finally(async () => {
        await load();
        setBusy(false);
      });
  }

  const squad = home?.kind === "in-squad" ? home.squad : null;
  const workoutOpen = workout && (workoutState === "active" || workoutState === "paused");
  // A run, walk, hike or ride: "again" starts it in one tap with the choices used last time.
  const quickAgain = lastActivity && QUICK_START.has(lastActivity) ? (guide.memory.quick[lastActivity] ?? NO_CHOICE) : null;
  const me = goals?.find((r) => r.is_me) ?? null;
  const [line1, line2] = headline(week, me ? { days: me.days_this_week, goal: me.weekly_goal } : null);
  const seats = squad ? Math.max(0, 6 - squad.members.length) : 0;
  const invite = squad?.inviteCode ? () => void Share.share({ message: inviteMessage(squad.name, squad.inviteCode!) }) : undefined;
  const date = new Date().toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
  const ranks = [
    myRank ? { value: `#${myRank.rank}`, label: `you in ${myRank.city}`, onPress: () => router.navigate("/standings") } : null,
    squad && squadRank ? { value: `#${squadRank.rank}`, label: `squad in ${squadRank.city}`, onPress: () => router.navigate("/standings") } : null,
    progress
      ? { value: String(progress.season_workouts), label: progress.season_workouts === 1 ? "workout this season" : "workouts this season", onPress: () => router.push("/profile") }
      : null,
  ].filter((x) => x !== null);

  const footer = workoutOpen ? (
    <>
      <Chalk voice="small" muted style={styles.centered}>
        {`${activityInfo(workout.activity).label} ${workoutState === "paused" ? "paused" : "in progress"}`}
      </Chalk>
      <TrackAction label="Back to workout" onPress={() => router.push("/workout")} />
    </>
  ) : workout ? (
    <TrackAction label="View finished workout" onPress={() => router.push("/workout")} />
  ) : lastActivity ? (
    // The daily routine in one tap; anything else is one more.
    <TrackAction
      label={`${quickAgain ? quickTitle(lastActivity, quickAgain.indoor) : activityInfo(lastActivity).label} again`}
      hint={quickAgain || !(lastActivity === "strength" || canPlan(lastActivity)) ? "Starts the timer now" : "Choose your session, then start"}
      onPress={() => {
        // Runs, walks, hikes and rides start straight away, the way they were last set up (where, goal).
        // Planners open with "Repeat" at the top, so the usual session is still two taps away.
        if (quickAgain) startQuick(lastActivity, quickAgain);
        else if (lastActivity === "strength") router.push("/strength");
        else if (canPlan(lastActivity)) router.push({ pathname: "/plan-workout", params: { activity: lastActivity } });
        else if (startWorkout(lastActivity)) router.push("/workout");
      }}
      other={() => router.push("/start-workout")}
    />
  ) : (
    <TrackAction label="Start a workout" onPress={() => router.push("/start-workout")} />
  );

  return (
    <Screen
      footer={footer}
      aboveTabBar
      onScroll={(e) => {
        // The clock and battery stay white over the floodlit header, then follow the appearance below it.
        const over = e.nativeEvent.contentOffset.y < headerHeight - insets.top;
        if (over !== statusLight.current) {
          statusLight.current = over;
          setStatusBarStyle(over ? "light" : "auto", true);
        }
      }}
      refreshControl={
        <RefreshControl
          tintColor={palette.field.textMuted}
          refreshing={refreshing}
          onRefresh={async () => {
            setRefreshing(true);
            await load();
            setRefreshing(false);
          }}
        />
      }
    >
      {/* The floodlit header, edge to edge and up under the clock: my week, the season lap, the squad's lanes.
          Everything to read (requests, results) sits below it on the everyday ground, in light or dark. */}
      <Field>
        <FloodlitHeader onHeight={setHeaderHeight}>
          {/* The week in one sentence, who and where under it, my avatar to the right (opens Me). */}
          <Enter index={0}>
            <View style={styles.header}>
              <View style={styles.headerText}>
                <Chalk voice="headline" accessibilityRole="header" accessibilityLabel={`${line1} ${line2}`}>
                  {`${line1}\n${line2}`}
                </Chalk>
                <Chalk voice="small" muted numberOfLines={2}>
                  {[squad?.name, squad?.city, date].filter(Boolean).join(SEP)}
                </Chalk>
              </View>
              <PressScale accessibilityRole="button" accessibilityLabel="Your profile and workouts" onPress={() => router.push("/profile")}>
                <Avatar name={null} letters={initials(me?.display_name ?? null)} path={myAvatar} size={44} tone="accent" />
              </PressScale>
            </View>
          </Enter>
          {/* The season as a lap of the track, then where I and my squad stand. */}
          {progress ? (
            <Enter index={1} style={styles.season}>
              <SeasonOval
                width={width - layout.gutter * 2}
                week={week}
                points={formatPoints(progress.season_points)}
                caption={`${season} points${SEP}week ${week} of ${SEASON_WEEKS}`}
                onPress={() => router.push("/profile")}
              />
              <StatRule items={ranks} />
            </Enter>
          ) : home === null && !loadError ? (
            <Loading label="Loading your squad" />
          ) : null}
          {/* The squad's week: one lane each, me first, open lanes while there are seats. */}
          <Enter index={2} style={styles.section}>
            <TrackHeading
              title={squad ? "The squad this week" : "Your week"}
              action={squad ? { label: "See squad", onPress: () => router.navigate("/squad") } : undefined}
            />
            {goalsError ? (
              <Pressable accessibilityRole="button" onPress={() => void loadGoals()}>
                <Chalk voice="body" muted>{`${goalsError} Tap to try again.`}</Chalk>
              </Pressable>
            ) : goals ? (
              <Lanes
                lanes={lanes(goals, seats)}
                onLane={(lane) => (lane.isMe ? router.push("/profile") : router.push({ pathname: "/athlete/[id]", params: { id: lane.key } }))}
                onOpenLane={invite}
              />
            ) : null}
            {me && me.weekly_goal === null && (
              <Pressable accessibilityRole="button" onPress={() => router.push("/settings")} hitSlop={8}>
                <Chalk voice="small" you>
                  Set a weekly goal to draw your finish line
                </Chalk>
              </Pressable>
            )}
          </Enter>
        </FloodlitHeader>
      </Field>

      {loadError && <Notice message={loadError} action={{ label: "Try again", onPress: () => void load() }} />}
      {/* Waiting on you, like a join request: a workout from another app to add or dismiss. */}
      <DetectedWorkouts list={detected} />
      {/* Needs the captain's decision, so it comes before anything to browse. */}
      {squad && <SquadPanel squad={squad} myUserId={userId} busy={busy} act={act} part="requests" actions={squadActions} />}

      {/* Without a squad: points count either way; a squad is the invitation that comes next. */}
      {home?.kind === "no-squad" && (
        <Card>
          <Photo source={HERO_PHOTOS.squad} aspectRatio={16 / 9}>
            <T variant="title" style={styles.onPhoto}>
              Train with a squad
            </T>
            <T variant="small" style={styles.onPhotoMuted}>
              Your points count either way. A squad keeps you showing up.
            </T>
          </Photo>
          {home.pending.map((r) => (
            <ListRow
              key={r.id}
              title={r.squadName}
              subtitle={r.city ? `${r.city}${SEP}waiting for the captain` : "Waiting for the captain"}
              trailing={
                <Button
                  label="Cancel"
                  variant="ghost"
                  disabled={busy}
                  accessibilityLabel={`Cancel your request to join ${r.squadName}`}
                  onPress={() => act(() => squadApi.cancelRequest(r.id))}
                />
              }
            />
          ))}
          <View style={styles.actions}>
            <Button label="Join with an invite code" variant="secondary" onPress={() => router.push("/join")} />
            <Button label="Start a squad" variant="ghost" onPress={() => router.push("/create-squad")} />
          </View>
        </Card>
      )}

      {/* Results: teammates' latest workouts with a squad, my own without one. */}
      {squad && lately && (
        <Enter index={3} style={styles.section}>
          <TrackHeading title="Squad lately" />
          {teammates.length === 0 ? (
            <Chalk voice="body" muted>
              No teammate workouts this week yet.
            </Chalk>
          ) : (
            <View>
              {teammates.map((r) => (
                <ResultRow
                  key={r.session_id}
                  name={r.display_name?.trim().split(/\s+/)[0] || "Athlete"}
                  what={`${activityLabel(r.activity)}${SEP}${r.active_minutes} min${SEP}${dayLabel(r.local_date, new Date())}`}
                  outcome={r.status === "accepted" ? `+${r.points}` : outcomeLabel(r.status, r.points)}
                  earned={r.status === "accepted"}
                  onPress={() => router.push({ pathname: "/athlete/[id]", params: { id: r.user_id } })}
                />
              ))}
            </View>
          )}
        </Enter>
      )}
      {home?.kind === "no-squad" && myRecent && myRecent.length > 0 && (
        <Enter index={3} style={styles.section}>
          <TrackHeading title="Your recent workouts" action={{ label: "See all", onPress: () => router.push("/profile") }} />
          <View>
            {myRecent.map((w) => {
              const score = w.workout_scores;
              const earned = score?.status === "accepted";
              return (
                <ResultRow
                  key={w.id}
                  name="You"
                  you
                  what={`${activityLabel(w.activity)}${SEP}${Math.round((w.active_seconds ?? 0) / 60)} min${SEP}${dayLabel(w.local_date, new Date())}`}
                  outcome={earned ? `+${score.total}` : outcomeLabel(score?.status, score?.total ?? 0)}
                  earned={earned}
                />
              );
            })}
          </View>
        </Enter>
      )}
    </Screen>
  );
}

/** How many teammate workouts "Squad lately" shows; the full list is on the Squad tab. */
const LATELY_ROWS = 6;

const squadActions = {
  decide: squadApi.decide,
  remove: squadApi.remove,
  makeCaptain: squadApi.makeCaptain,
  newInviteCode: squadApi.newInviteCode,
  setHomeCity: squadApi.setHomeCity,
  leave: squadApi.leave,
};

/**
 * The floodlit block at the top of Home: the field's black runs edge to edge and up behind the status bar
 * (and further up, so pulling to refresh never shows a seam). Reports its height for the status bar switch.
 */
function FloodlitHeader({ children, onHeight }: { children: ReactNode; onHeight: (h: number) => void }) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const top = insets.top + space.md;
  return (
    <View
      onLayout={(e) => onHeight(e.nativeEvent.layout.height)}
      style={[
        styles.floodlit,
        {
          backgroundColor: t.color.background,
          marginTop: -top,
          paddingTop: top,
          marginLeft: -(insets.left + layout.gutter),
          marginRight: -(insets.right + layout.gutter),
          paddingLeft: insets.left + layout.gutter,
          paddingRight: insets.right + layout.gutter,
        },
      ]}
    >
      <View style={[styles.overscroll, { backgroundColor: t.color.background }]} />
      {children}
    </View>
  );
}

/** One line of the results: who, what, and the points it earned (or why it earned none). */
function ResultRow({ name, what, outcome, earned, you = false, onPress }: { name: string; what: string; outcome: string; earned: boolean; you?: boolean; onPress?: () => void }) {
  const ink = useInk();
  return (
    <Pressable
      accessibilityRole={onPress ? "button" : undefined}
      accessibilityLabel={`${name}, ${what}, ${outcome}`}
      onPress={onPress}
      style={({ pressed }) => [styles.result, { borderTopColor: ink.lineFaint }, pressed && onPress ? { backgroundColor: ink.pressed } : null]}
    >
      <View style={styles.resultText}>
        <Chalk voice="label" you={you} numberOfLines={1}>
          {name}
        </Chalk>
        <Chalk voice="small" muted numberOfLines={1}>
          {what}
        </Chalk>
      </View>
      <Chalk voice={earned ? "lane" : "small"} muted={!earned}>
        {outcome}
      </Chalk>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "flex-start", gap: space.md },
  headerText: { flex: 1, gap: space.xs },
  centered: { textAlign: "center" },
  season: { gap: space.lg, alignItems: "stretch" },
  section: { gap: space.sm },
  floodlit: { gap: layout.sectionGap, paddingBottom: space.xl },
  overscroll: { position: "absolute", left: 0, right: 0, top: -1000, height: 1000 },
  result: { flexDirection: "row", alignItems: "center", gap: space.md, minHeight: 56, borderTopWidth: 1, paddingVertical: space.xs },
  resultText: { flex: 1, gap: 2 },
  actions: { gap: space.xs },
  onPhoto: { color: "#FFFFFF" },
  onPhotoMuted: { color: "rgba(255,255,255,0.85)" },
});
