import { SEP } from "@squad-six/shared";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { Alert, RefreshControl, ScrollView, Share, StyleSheet, View } from "react-native";
import { Button } from "@/components/button";
import { Card } from "@/components/card";
import { Enter } from "@/components/enter";
import { ListGroup } from "@/components/list-group";
import { ListRow } from "@/components/list-row";
import { Loading } from "@/components/loading";
import { Notice } from "@/components/notice";
import { Screen } from "@/components/screen";
import { T } from "@/components/screen-text";
import { useSession } from "@/lib/session";
import { takeRouteAfterOnboarding } from "@/features/onboarding/next-route";
import { readPendingInvite } from "@/features/squads/pending-invite";
import { loadWeekGoals } from "@/features/goals/api";
import { WeekStrip } from "@/features/goals/week-strip";
import type { MyWorkout, Progress, SquadActivityRow, WeekGoalRow } from "@squad-six/shared";
import { loadSquadHome, squadApi, type SquadHome } from "@/features/squads/api";
import { squadErrorMessage } from "@/features/squads/errors";
import { inviteMessage, inviteReason } from "@/features/squads/invite";
import { loadMyProgress } from "@/features/progress/api";
import { formatPoints, seasonYears } from "@/features/standings/view";
import { ACTIVITIES, activityInfo, stateOf, type Activity } from "@/features/workout/machine";
import { loadMyWorkouts, loadSquadActivity } from "@/features/history/api";
import { activityLabel, dayLabel, outcomeLabel } from "@/features/history/view";
import { ActivityCard } from "@/features/history/activity-card";
import { loadAthleteStandings, loadSquadStandings } from "@/features/standings/api";
import { SectionHeader } from "@/components/section-header";
import { ButtonRow } from "@/components/button-row";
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
import { layout, space } from "@/theme/tokens";
import { Photo } from "@/components/photo";
import { HERO_PHOTOS } from "@/theme/photos";
import { loadErrorMessage } from "@/lib/errors";

// Home tab. Top to bottom: the squad's sign, this week's rings, anything waiting on you, your season
// in one line (the details are on Profile), then what teammates did lately. The one main action (start or return to a workout) is pinned at the bottom, in thumb reach.
// Everything else has its own tab; the squad's members and invite code are on the Squad tab.
export default function HomeScreen() {
  const { session } = useSession();
  const userId = session!.user.id;
  const guide = useGuideMemory(userId);
  const [home, setHome] = useState<SquadHome | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const season = seasonYears(new Date())[0];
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
  const avatars = useAvatarPaths([userId, ...teammates.map((r) => r.user_id)]);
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

  const footer = workoutOpen ? (
    <>
      <T variant="small" tone="textMuted" align="center" accessibilityLiveRegion="polite">
        {`${activityInfo(workout.activity).label} ${workoutState === "paused" ? "paused" : "in progress"}`}
      </T>
      <Button label="Back to workout" onPress={() => router.push("/workout")} />
    </>
  ) : workout ? (
    <Button label="View finished workout" onPress={() => router.push("/workout")} />
  ) : lastActivity ? (
    // The daily routine in one tap; anything else is one more.
    <ButtonRow>
      <Button label="Other workout" variant="secondary" onPress={() => router.push("/start-workout")} />
      <Button
        label={`${quickAgain ? quickTitle(lastActivity, quickAgain.indoor) : activityInfo(lastActivity).label} again`}
        accessibilityHint={quickAgain || !(lastActivity === "strength" || canPlan(lastActivity)) ? "Starts the timer now" : "Choose your session, then start"}
        onPress={() => {
          // Runs, walks, hikes and rides start straight away, the way they were last set up (where, goal).
          // Planners open with "Repeat" at the top, so the usual session is still two taps away.
          if (quickAgain) startQuick(lastActivity, quickAgain);
          else if (lastActivity === "strength") router.push("/strength");
          else if (canPlan(lastActivity)) router.push({ pathname: "/plan-workout", params: { activity: lastActivity } });
          else if (startWorkout(lastActivity)) router.push("/workout");
        }}
      />
    </ButtonRow>
  ) : (
    <Button label="Start a workout" onPress={() => router.push("/start-workout")} />
  );

  return (
    <Screen
      footer={footer}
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
      <Enter index={0}>
        <HomeHeader
          title={squad?.name ?? "Squad Six"}
          subtitle={squad ? `${squad.city}${SEP}${squad.members.length} of 6 members` : undefined}
          initials={initials(goals?.find((r) => r.is_me)?.display_name ?? null)}
          avatarPath={myAvatar}
        />
      </Enter>

      {loadError && <Notice message={loadError} action={{ label: "Try again", onPress: () => void load() }} />}

      <Enter index={1}>
        <WeekStrip
          rows={goals}
          inSquad={home?.kind !== "no-squad"}
          error={goalsError}
          onRetry={() => void loadGoals()}
          onPress={squad ? () => router.navigate("/squad") : undefined}
          onMine={() => router.push("/profile")}
          onSetGoal={() => router.push("/settings")}
        />
      </Enter>
      {home === null && !loadError && <Loading label="Loading your squad" />}

      {/* Waiting on you, like a join request: a workout from another app to add or dismiss. */}
      <DetectedWorkouts list={detected} />

      {/* Needs the captain's decision, so it comes before anything to browse. */}
      {squad && <SquadPanel squad={squad} myUserId={userId} busy={busy} act={act} part="requests" actions={squadActions} />}

      {/* While the squad has open seats, inviting comes first: the squad is the product. */}
      {squad?.inviteCode && inviteReason(squad.name, squad.members.length) ? (
        <Card>
          <View style={styles.cardText}>
            <T variant="headline">Fill your squad</T>
            <T tone="textMuted">{inviteReason(squad.name, squad.members.length)!}</T>
          </View>
          <Button
            label="Invite friends"
            variant="secondary"
            accessibilityHint="Opens the share sheet with your invite code"
            onPress={() => Share.share({ message: inviteMessage(squad.name, squad.inviteCode!) })}
          />
        </Card>
      ) : null}

      {/* My season in one line: the tiles and history live on the Me tab, so Home stays about this week. */}
      {progress && (
        <Enter index={2}>
          <ListGroup>
            <ListRow
              title={`Your ${season} season`}
              subtitle={[
                `${progress.season_workouts} ${progress.season_workouts === 1 ? "workout" : "workouts"}`,
                myRank ? `You #${myRank.rank} in ${myRank.city}` : null,
                squad && squadRank ? `Squad #${squadRank.rank}` : null,
              ]
                .filter(Boolean)
                .join(SEP)}
              value={`${formatPoints(progress.season_points)} pts`}
              figure
              accessibilityHint="Opens your season and workouts"
              onPress={() => router.push("/profile")}
            />
          </ListGroup>
        </Enter>
      )}

      {/* Without a squad: everything above already works on your own (points, People rankings); a squad is
          the invitation that comes next, still on the first screen. */}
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

      {/* No squad yet: my own latest workouts fill the space teammates' would. */}
      {home?.kind === "no-squad" && myRecent && myRecent.length > 0 && (
        <Enter index={3}>
          <View style={styles.section}>
            <SectionHeader title="Your recent workouts" action={{ label: "See all", onPress: () => router.push("/profile") }} />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.carousel}>
              {myRecent.map((w) => {
                const score = w.workout_scores;
                const earned = score?.status === "accepted";
                return (
                  <ActivityCard
                    key={w.id}
                    width={LATELY_CARD}
                    name="You"
                    nameForInitials={goals?.find((r) => r.is_me)?.display_name ?? null}
                    avatarPath={myAvatar}
                    when={dayLabel(w.local_date, new Date())}
                    activity={activityLabel(w.activity)}
                    minutes={Math.round((w.active_seconds ?? 0) / 60)}
                    outcome={earned ? `+${score.total}` : outcomeLabel(score?.status, score?.total ?? 0)}
                    earned={earned}
                  />
                );
              })}
            </ScrollView>
          </View>
        </Enter>
      )}

      {/* Squad lately: what teammates did this week, the accountability part of the squad, right on Home. */}
      {squad && lately && (
        <Enter index={3}>
          <View style={styles.section}>
            <SectionHeader title="Squad lately" action={{ label: "See squad", onPress: () => router.navigate("/squad") }} />
            {teammates.length === 0 ? (
              <T tone="textMuted">No teammate workouts this week yet.</T>
            ) : (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.carousel}>
                {teammates.map((r) => (
                  <ActivityCard
                    key={r.session_id}
                    width={LATELY_CARD}
                    name={r.display_name ?? "Athlete"}
                    nameForInitials={r.display_name}
                    avatarPath={avatars[r.user_id] ?? null}
                    when={dayLabel(r.local_date, new Date())}
                    activity={activityLabel(r.activity)}
                    minutes={r.active_minutes}
                    outcome={r.status === "accepted" ? `+${r.points}` : outcomeLabel(r.status, r.points)}
                    earned={r.status === "accepted"}
                  />
                ))}
              </ScrollView>
            )}
          </View>
        </Enter>
      )}
    </Screen>
  );
}

/** How many teammate workouts "Squad lately" shows; the full list is on the Squad tab. */
const LATELY_ROWS = 6;
/** Width of one card in the "Squad lately" row: the next card peeks in, so it reads as scrollable. */
const LATELY_CARD = 212;

const squadActions = {
  decide: squadApi.decide,
  remove: squadApi.remove,
  makeCaptain: squadApi.makeCaptain,
  newInviteCode: squadApi.newInviteCode,
  setHomeCity: squadApi.setHomeCity,
  leave: squadApi.leave,
};

/** The squad's name in big type, today's date with the squad's city under it, and my avatar (opens the Me tab). */
function HomeHeader({ title, subtitle, initials: letters, avatarPath }: { title: string; subtitle?: string; initials: string; avatarPath: string | null }) {
  const date = new Date().toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" });
  return (
    <View style={styles.header}>
      <View style={styles.headerText}>
        <T variant="sign" accessibilityRole="header" numberOfLines={2}>
          {title}
        </T>
        <T variant="small" tone="textMuted">
          {subtitle ? `${date}${SEP}${subtitle}` : date}
        </T>
      </View>
      <PressScale
        accessibilityRole="button"
        accessibilityLabel="Your profile and workouts"
        onPress={() => router.push("/profile")}
        style={styles.avatar}
      >
        <Avatar name={null} letters={letters} path={avatarPath} size={44} tone="accent" />
      </PressScale>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "flex-start", gap: space.md },
  headerText: { flex: 1, gap: space.xxs },
  avatar: { marginTop: space.xs },
  cardText: { gap: space.xs },
  section: { gap: layout.headingGap },
  // The row runs edge to edge while its first card lines up with the screen's content.
  bleed: { marginHorizontal: -layout.gutter },
  carousel: { gap: space.sm + space.xs, paddingHorizontal: layout.gutter },
  actions: { gap: space.xs },
  onPhoto: { color: "#FFFFFF" },
  onPhotoMuted: { color: "rgba(255,255,255,0.85)" },
});
