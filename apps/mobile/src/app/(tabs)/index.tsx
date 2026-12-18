import { SEP } from "@squad-six/shared";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { Alert, Pressable, RefreshControl, StyleSheet, View } from "react-native";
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
import { loadMyProgress } from "@/features/progress/api";
import { currentSeason, deviceToday } from "@/lib/today";
import { ACTIVITIES, activityInfo, stateOf, type Activity } from "@/features/workout/machine";
import { loadMyWorkouts, loadSquadActivity } from "@/features/history/api";
import { activityLabel, dayLabel, outcomeLabel } from "@/features/history/view";
import { loadLeaderboard } from "@/features/standings/api";
import { hydrateWorkout, startWorkout } from "@/features/workout/store";
import { canPlan } from "@/features/guide/templates";
import { useGuideMemory } from "@/features/guide/store";
import { NO_CHOICE, quickTitle, startQuick } from "@/features/workout/quick-start";
import { QUICK_START } from "@/features/workout/session-setup";
import { DetectedWorkouts } from "@/features/workout/import/detected-card";
import { syncImports, usePendingImports } from "@/features/workout/import/store";
import { useWorkout } from "@/features/workout/use-workout";
import { PressScale } from "@/components/press-scale";
import { Avatar } from "@/components/avatar";
import { useAvatarPaths } from "@/features/photos/avatars";
import { initials } from "@/features/goals/view";
import { space } from "@/theme/tokens";
import { Photo } from "@/components/photo";
import { HERO_PHOTOS } from "@/theme/photos";
import { loadErrorMessage } from "@/lib/errors";
import { Chalk, TrackHeading, useInk } from "@/features/home/track";
import { dailyLine } from "@/features/home/daily-line";
import { seasonWeek } from "@/features/home/track-view";
import { Figures, HomeTopLine, MyWeek, SeasonPoints, SquadGlance, TodayPanel, type Ahead, type Figure, type GlanceMember } from "@/features/home/home-parts";
import { useGymToday } from "@/features/strength/today";
import { previewPlan, startStrength } from "@/features/strength/actions";
import { targetLine } from "@/features/strength/exercise-card";
import { estimateMinutes, setCount } from "@/features/strength/plan";

// Home tab (second pass, 2026-12-09, from Caleb's review of the rendered screen). One focal point: today's
// training on the floodlit black panel, with the one action to start it. Under it, smaller: my week, my
// season (points in teal, and how far to the next place), the three standings figures, then a short glance
// at the squad (the full week, activity and chat live on the Squad tab, so nothing is repeated here).
// Nothing is drawn from data the app does not have.
export default function HomeScreen() {
  const { session } = useSession();
  const userId = session!.user.id;
  const guide = useGuideMemory(userId);
  const gym = useGymToday(userId);
  const [home, setHome] = useState<SquadHome | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const season = currentSeason().name;
  const week = seasonWeek(deviceToday());
  // My own season (points, workouts, goal streak); null until loaded or if it failed.
  const [progress, setProgress] = useState<Progress | null>(null);
  // This week's goal progress for me and my squad (null while loading).
  const [goals, setGoals] = useState<WeekGoalRow[] | null>(null);
  // The activity of my most recent workout, for the one-tap "again".
  const [lastActivity, setLastActivity] = useState<Activity | null>(null);
  const { workout } = useWorkout();
  // Workouts other apps saved to Apple Health, waiting to be added.
  const detected = usePendingImports(userId);
  // Teammates' latest workouts (summaries from squad_activity) and my squad's place in its city.
  const [lately, setLately] = useState<SquadActivityRow[] | null>(null);
  const [squadRank, setSquadRank] = useState<{ rank: number; city: string } | null>(null);
  // My place on the People board in my city, and the athlete just above me.
  const [myRank, setMyRank] = useState<{ rank: number; city: string; ahead: Ahead | null } | null>(null);
  // My latest workouts, shown on Home when I have no squad.
  const [myRecent, setMyRecent] = useState<MyWorkout[] | null>(null);
  const avatars = useAvatarPaths([userId, ...(goals ?? []).map((g) => g.user_id)]);
  const workoutState = workout ? stateOf(workout.events) : null;

  const load = useCallback(async () => {
    loadWeekGoals()
      .then(setGoals)
      .catch(() => setGoals(null));
    loadMyWorkouts(RECENT_ROWS)
      .then((rows) => {
        setMyRecent(rows);
        const last = rows[0];
        setLastActivity(ACTIVITIES.find((a) => a.value === last?.activity && a.value !== "other")?.value ?? null);
      })
      .catch(() => setMyRecent(null));
    loadLeaderboard("athletes", "city", "this_season", 0, 3)
      .then((rows) => {
        const me = rows.find((r) => r.is_me);
        if (!me?.rank || !me.city) return setMyRank(null);
        // The nearest athlete ranked above me (ties share a rank, so the next rank up).
        const above = rows.filter((r) => r.rank !== null && r.rank < me.rank!).sort((a, b) => b.rank! - a.rank!)[0];
        setMyRank({
          rank: me.rank,
          city: me.city,
          ahead: above ? { name: firstName(above.name), rank: above.rank!, points: above.points } : null,
        });
      })
      .catch(() => setMyRank(null));
    loadSquadActivity(7)
      .then(setLately)
      .catch(() => setLately(null));
    loadLeaderboard("squads", "city", "this_season", 0, 3)
      .then((rows) => {
        const mine = rows.find((r) => r.is_me);
        setSquadRank(mine?.rank && mine.city ? { rank: mine.rank, city: mine.city } : null);
      })
      .catch(() => setSquadRank(null));
    try {
      setHome(await loadSquadHome(userId));
      setLoadError(null);
      setProgress(await loadMyProgress().catch(() => null));
    } catch (e) {
      setLoadError(loadErrorMessage("your squad", e));
    }
  }, [userId]);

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
      // Brings back a workout that was running when the app was closed (saved on the phone or open on the server).
      hydrateWorkout(userId);
      void syncImports(userId);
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
  const line = dailyLine();
  const date = new Date().toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
  const city = (name: string) => name.split(",")[0];

  // Today: the running workout, else the gym plan's next session (or the usual focus), else my last
  // activity again, else a first workout.
  const gymToday = gym?.plan && gym.plan.items.length > 0 && (gym.setup.mode === "plan" || lastActivity === "strength" || lastActivity === null) ? gym : null;
  const today: Parameters<typeof TodayPanel>[0] = workoutOpen
    ? {
        live: `${activityInfo(workout.activity).label} ${workoutState === "paused" ? "paused" : "in progress"}`,
        title: workout.plan?.title ?? activityInfo(workout.activity).label,
        detail: null,
        action: { label: "Back to workout", onPress: () => router.push("/workout") },
      }
    : workout
      ? { title: "Workout finished", detail: "See how it scored.", action: { label: "View finished workout", onPress: () => router.push("/workout") } }
      : gymToday?.plan
        ? {
            title: gymToday.plan.title,
            detail: gymToday.where,
            items: gymToday.plan.items.map((i) => ({ key: i.id, name: i.name, target: targetLine(i) })),
            summary: `${setCount(gymToday.plan)} sets · about ${estimateMinutes(gymToday.plan)} min`,
            action: { label: `Start ${gymToday.plan.title}`, hint: "Starts the timer", onPress: () => void startStrength(gymToday.plan, gymToday.planDay) },
            links: [
              { label: "Change", onPress: () => previewPlan({ plan: gymToday.plan!, routineId: null, planDay: gymToday.planDay }) },
              { label: "Gym options", onPress: () => router.push("/strength") },
              { label: "Other workout", onPress: () => router.push("/start-workout") },
            ],
          }
        : lastActivity
          ? {
              title: quickAgain ? quickTitle(lastActivity, quickAgain.indoor) : activityInfo(lastActivity).label,
              detail: quickAgain || !(lastActivity === "strength" || canPlan(lastActivity)) ? "Your last workout, set up the same way. The timer starts straight away." : "Your last workout. Choose the session, then start.",
              action: {
                label: `Start ${(quickAgain ? quickTitle(lastActivity, quickAgain.indoor) : activityInfo(lastActivity).label).toLowerCase()}`,
                onPress: () => {
                  // Runs, walks, hikes and rides start straight away, the way they were last set up (where, goal).
                  if (quickAgain) startQuick(lastActivity, quickAgain);
                  else if (lastActivity === "strength") router.push("/strength");
                  else if (canPlan(lastActivity)) router.push({ pathname: "/plan-workout", params: { activity: lastActivity } });
                  else if (startWorkout(lastActivity)) router.push("/workout");
                },
              },
              links: [
                { label: "Gym", onPress: () => router.push("/strength") },
                { label: "Other workout", onPress: () => router.push("/start-workout") },
              ],
            }
          : { title: "Your first workout", detail: "Pick what you're doing. Points come from the live workout.", action: { label: "Start a workout", onPress: () => router.push("/start-workout") } };

  const figures: Figure[] = [
    { key: "me", label: "Your rank", value: myRank ? `#${myRank.rank}` : null, context: myRank ? city(myRank.city) : "no points yet", onPress: () => router.navigate("/standings") },
    {
      key: "squad",
      label: "Squad rank",
      value: squad && squadRank ? `#${squadRank.rank}` : null,
      context: squad ? (squadRank ? city(squadRank.city) : "4 members to rank") : "no squad",
      onPress: () => router.navigate(squad ? "/standings" : "/squad"),
    },
    { key: "workouts", label: "Workouts", value: progress ? progress.season_workouts.toLocaleString("en-US") : null, context: "this season", onPress: () => router.push("/profile") },
  ];

  const teammate = (lately ?? []).find((r) => !r.is_me) ?? null;
  const requests = squad?.requests ?? [];
  const members: GlanceMember[] = (goals ?? []).map((g) => ({ id: g.user_id, name: g.display_name ?? "Athlete", path: avatars[g.user_id] ?? null, trained: g.days_this_week > 0, isMe: g.is_me }));

  return (
    <Screen
      aboveTabBar
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={async () => {
            setRefreshing(true);
            await load();
            setRefreshing(false);
          }}
        />
      }
    >
      {/* A line for the day that speaks to them as an athlete, then week number and date. */}
      <Enter index={0}>
        <HomeTopLine
          avatar={
            <PressScale accessibilityRole="button" accessibilityLabel="Your profile and workouts" onPress={() => router.push("/profile")}>
              <Avatar name={null} letters={initials(me?.display_name ?? null)} path={avatars[userId] ?? null} size={40} tone="accent" />
            </PressScale>
          }
        >
          <T variant="title" accessibilityRole="header" numberOfLines={2} style={styles.line}>
            {line}
          </T>
          <T variant="small" tone="textMuted" numberOfLines={2}>
            {`${season}, week ${week}${SEP}${date}`}
          </T>
        </HomeTopLine>
      </Enter>

      {loadError && <Notice message={loadError} action={{ label: "Try again", onPress: () => void load() }} />}

      <Enter index={1}>
        <TodayPanel {...today} />
      </Enter>

      {/* Waiting on you: a workout from another app to add or dismiss. */}
      <DetectedWorkouts list={detected} />

      {me ? (
        <Enter index={2}>
          <MyWeek days={me.days_this_week} goal={me.weekly_goal} streak={progress?.goal_streak ?? 0} onSetGoal={() => router.push("/settings")} />
        </Enter>
      ) : null}

      {progress ? (
        <Enter index={3} style={styles.season}>
          <SeasonPoints season={season} points={progress.season_points} ahead={myRank?.ahead ?? null} leading={myRank?.rank === 1} onPress={() => router.push("/profile")} />
          <Figures items={figures} />
        </Enter>
      ) : home === null && !loadError ? (
        <Loading label="Loading your season" />
      ) : null}

      {squad && (
        <Enter index={4}>
          <SquadGlance
            name={squad.name}
            members={members}
            latest={teammate ? { who: teammate.display_name?.trim() || "Athlete", what: `${activityLabel(teammate.activity)}${SEP}${teammate.active_minutes} min${SEP}${dayLabel(teammate.local_date, new Date())}`, points: teammate.status === "accepted" ? `+${teammate.points}` : null } : null}
            request={requests.length === 0 ? null : requests.length === 1 ? `${requests[0].name?.trim() || "Someone"} wants to join` : `${requests.length} people want to join`}
            onOpen={() => router.navigate("/squad")}
            onRequest={() => router.navigate("/squad?view=members")}
          />
        </Enter>
      )}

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

      {home?.kind === "no-squad" && myRecent && myRecent.length > 0 && (
        <Enter index={5} style={styles.section}>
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
                  what={`${activityLabel(w.activity, w.activity_name)}${SEP}${Math.round((w.active_seconds ?? 0) / 60)} min${SEP}${dayLabel(w.local_date, new Date())}`}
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

const firstName = (name: string | null) => name?.trim().split(/\s+/)[0] || "Athlete";

/** How many of my own workouts Home lists when I have no squad. */
const RECENT_ROWS = 3;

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
  // The daily line: smaller than a screen title so two lines stay a quiet top line, not a headline.
  line: { fontSize: 26, lineHeight: 28 },
  season: { gap: space.md },
  section: { gap: space.sm },
  result: { flexDirection: "row", alignItems: "center", gap: space.md, minHeight: 56, borderTopWidth: 1, paddingVertical: space.xs },
  resultText: { flex: 1, gap: 2 },
  actions: { gap: space.xs },
  onPhoto: { color: "#FFFFFF" },
  onPhotoMuted: { color: "rgba(255,255,255,0.85)" },
});
