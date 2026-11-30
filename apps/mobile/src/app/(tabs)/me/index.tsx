import { SEP, workoutOutcome } from "@squad-six/shared";
import type { MyWorkout, Progress } from "@squad-six/shared";
import { router, Stack, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, RefreshControl, StyleSheet, View } from "react-native";
import { useCountUp } from "@/components/count-up";
import { EmptyState } from "@/components/empty-state";
import { ListGroup } from "@/components/list-group";
import { ListRow } from "@/components/list-row";
import { Loading } from "@/components/loading";
import { Notice } from "@/components/notice";
import { Screen } from "@/components/screen";
import { T } from "@/components/screen-text";
import { MetricTile } from "@/components/metric-tile";
import { SectionHeader } from "@/components/section-header";
import { WeekBars } from "@/components/week-bars";
import { initials } from "@/features/goals/view";
import { loadMyWorkouts } from "@/features/history/api";
import { loadMyProgress } from "@/features/progress/api";
import { loadSettings } from "@/features/settings/api";
import { formatPoints, seasonYears } from "@/features/standings/view";
import { useSession } from "@/lib/session";
import { useTheme } from "@/theme/theme";
import { activityLabel, dayLabel, outcomeWord } from "@/features/history/view";
import { fetchScoringStart } from "@/features/workout/transport";
import { formatDuration } from "@/features/workout/machine";
import { layout, minTouch, radius, space, state } from "@/theme/tokens";

// The Me tab, a profile: my avatar, name and city, my numbers (all-time workouts, season points, best
// streak), the last 12 weeks as a chart, then my workouts newest first (tap one for its breakdown).
// Settings is in the header.
export default function MeScreen() {
  const { session } = useSession();
  const userId = session!.user.id;
  const season = seasonYears(new Date())[0];
  const [profile, setProfile] = useState<{ name: string; city: string | null } | null>(null);
  const [progress, setProgress] = useState<Progress | null>(null);
  const [workouts, setWorkouts] = useState<MyWorkout[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  // When points started being awarded here; undefined until read (labels wait for it).
  const [scoringFrom, setScoringFrom] = useState<string | null | undefined>(undefined);

  const load = useCallback(async () => {
    try {
      fetchScoringStart().then(setScoringFrom, () => setScoringFrom(null));
      loadSettings(userId).then((s) => setProfile({ name: s.displayName, city: s.city }), () => {});
      loadMyProgress(season).then(setProgress, () => {});
      setWorkouts(await loadMyWorkouts());
      setError(null);
    } catch {
      setError("Couldn't load your workouts. Check your connection, then try again.");
    }
  }, [userId, season]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const today = new Date();
  const hasWorkouts = !!workouts && workouts.length > 0;

  return (
    <Screen
      header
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
      <Stack.Screen options={{ headerShown: true, title: "", headerRight: () => <SettingsButton /> }} />
      <ProfileHeader name={profile?.name ?? ""} city={profile?.city ?? null} />
      {progress && (
        <View style={styles.stats}>
          <ProfileStat value={progress.all_time_workouts.toLocaleString("en-US")} label="Workouts" />
          <ProfileStat value={formatPoints(progress.season_points)} label={`${season} points`} />
          <ProfileStat value={String(progress.best_streak)} label="Best streak" />
        </View>
      )}
      {progress && (
        <MetricTile
          wide
          icon="chart.bar.fill"
          title="This week"
          caption={progress.weekly_goal !== null ? `Goal: ${progress.weekly_goal} days a week` : "Days trained each week"}
          value={String(progress.weeks[progress.weeks.length - 1]?.days ?? 0)}
          unit={(progress.weeks[progress.weeks.length - 1]?.days ?? 0) === 1 ? "day" : "days"}
        >
          <WeekBars weeks={progress.weeks} goal={progress.weekly_goal} />
        </MetricTile>
      )}
      {hasWorkouts && <SectionHeader title="Activities" />}
      {error && <Notice message={error} action={{ label: "Try again", onPress: () => void load() }} />}
      {workouts === null && !error && <Loading label="Loading workouts" />}
      {workouts?.length === 0 && (
        <EmptyState
          title="No workouts yet"
          message="Your finished workouts and the points they earned will show up here."
          action={{ label: "Start a workout", onPress: () => router.push("/start-workout") }}
        />
      )}
      {workouts && hasWorkouts && (
        <ListGroup>
          {workouts.map((w) => (
            <ListRow
              key={w.id}
              title={activityLabel(w.activity)}
              subtitle={`${dayLabel(w.local_date, today)}${SEP}${formatDuration(w.active_seconds ?? 0)}`}
              value={
                scoringFrom === undefined
                  ? undefined
                  : (() => {
                      const o = workoutOutcome({
                        state: w.state,
                        startedAt: w.started_at,
                        endedAt: w.ended_at,
                        score: w.workout_scores,
                        scoringFrom,
                        now: today,
                      });
                      return outcomeWord(o.kind, o.points);
                    })()
              }
              chevron
              onPress={() => router.push({ pathname: "/past-workout/[id]", params: { id: w.id } })}
            />
          ))}
        </ListGroup>
      )}
      {__DEV__ && (
        <ListGroup>
          <ListRow title="Device check" subtitle="Development builds only" onPress={() => router.push("/device-check")} />
        </ListGroup>
      )}
      {workouts && workouts.length >= 100 && (
        <T variant="small" tone="textMuted" align="center">
          Showing your latest 100 workouts.
        </T>
      )}
    </Screen>
  );
}

/** A big teal avatar with my initials, my name and my city (never more precise than the city). */
function ProfileHeader({ name, city }: { name: string; city: string | null }) {
  const t = useTheme();
  return (
    <View style={styles.profile}>
      <View style={[styles.avatar, { backgroundColor: t.color.accent }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <T variant="title" tone="onAccent" maxFontSizeMultiplier={1.2}>
          {initials(name || null)}
        </T>
      </View>
      <View style={styles.profileText}>
        <T variant="title" accessibilityRole="header" numberOfLines={2}>
          {name || "You"}
        </T>
        {city ? (
          <T variant="small" tone="textMuted">
            {city}
          </T>
        ) : null}
      </View>
    </View>
  );
}

/** One number in the profile's stats row. Plain numbers count up. */
function ProfileStat({ value, label }: { value: string; label: string }) {
  const shown = useCountUp(value);
  return (
    <View style={styles.stat} accessible accessibilityLabel={`${label}, ${value}`}>
      <T variant="metric" numeric numberOfLines={1} adjustsFontSizeToFit>
        {shown}
      </T>
      <T variant="caption" tone="textMuted" numberOfLines={1}>
        {label}
      </T>
    </View>
  );
}

// iOS 26 and later already draws a glass button around header items, so this is the label alone.
function SettingsButton() {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push("/settings")}
      hitSlop={space.sm}
      style={({ pressed }) => [styles.headerButton, pressed && { opacity: state.pressedOpacity }]}
    >
      <T variant="label" tone="accent">
        Settings
      </T>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  profile: { flexDirection: "row", alignItems: "center", gap: space.md },
  avatar: { width: 76, height: 76, borderRadius: radius.pill, alignItems: "center", justifyContent: "center" },
  profileText: { flex: 1, gap: space.xxs },
  stats: { flexDirection: "row", gap: layout.headingGap },
  stat: { flex: 1, gap: space.xxs },
  headerButton: { minHeight: minTouch, justifyContent: "center" },
});
