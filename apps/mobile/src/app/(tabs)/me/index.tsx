import { SEP, workoutOutcome } from "@squad-six/shared";
import type { MyWorkout, Progress } from "@squad-six/shared";
import { router, Stack, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, RefreshControl, StyleSheet, View } from "react-native";
import { EmptyState } from "@/components/empty-state";
import { ListGroup } from "@/components/list-group";
import { ListRow } from "@/components/list-row";
import { ShowMoreRow } from "@/components/show-more-row";
import { needsToggle, previewRows } from "@/lib/preview";
import { Loading } from "@/components/loading";
import { Notice } from "@/components/notice";
import { Screen } from "@/components/screen";
import { T } from "@/components/screen-text";
import { SectionHeader } from "@/components/section-header";
import { initials } from "@/features/goals/view";
import { loadMyWorkouts } from "@/features/history/api";
import { loadMyProgress } from "@/features/progress/api";
import { SeasonCard } from "@/features/progress/season-card";
import { loadSettings } from "@/features/settings/api";
import { seasonYears } from "@/features/standings/view";
import { useSession } from "@/lib/session";
import { useTheme } from "@/theme/theme";
import { activityLabel, dayLabel, outcomeWord } from "@/features/history/view";
import { fetchScoringStart } from "@/features/workout/transport";
import { formatDuration } from "@/features/workout/machine";
import { minTouch, radius, space, state } from "@/theme/tokens";
import { loadErrorMessage } from "@/lib/errors";

// The Me tab, my history: avatar, name and city, my season as tiles (points, workouts, goal streak, next
// milestone, the last 12 weeks), then my workouts newest first (tap one for its breakdown).
// Settings is in the header.
/** How many of my workouts Activities shows before "Show all". */
const ACTIVITY_PREVIEW = 5;

export default function MeScreen() {
  const { session } = useSession();
  const userId = session!.user.id;
  const season = seasonYears(new Date())[0];
  const [profile, setProfile] = useState<{ name: string; city: string | null } | null>(null);
  const [progress, setProgress] = useState<Progress | null>(null);
  const [workouts, setWorkouts] = useState<MyWorkout[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  // Activities shows the latest few; the rest is one tap away.
  const [allWorkouts, setAllWorkouts] = useState(false);
  // When points started being awarded here; undefined until read (labels wait for it).
  const [scoringFrom, setScoringFrom] = useState<string | null | undefined>(undefined);

  const load = useCallback(async () => {
    try {
      fetchScoringStart().then(setScoringFrom, () => setScoringFrom(null));
      loadSettings(userId).then((s) => setProfile({ name: s.displayName, city: s.city }), () => {});
      loadMyProgress(season).then(setProgress, () => {});
      setWorkouts(await loadMyWorkouts());
      setError(null);
    } catch (e) {
      setError(loadErrorMessage("your workouts", e));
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
      {progress && <SeasonCard progress={progress} season={season} />}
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
          {previewRows(workouts, ACTIVITY_PREVIEW, allWorkouts).map((w) => (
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
          {needsToggle(workouts, ACTIVITY_PREVIEW) ? (
            <ShowMoreRow expanded={allWorkouts} total={workouts.length} noun="workouts" onToggle={() => setAllWorkouts((v) => !v)} />
          ) : null}
        </ListGroup>
      )}
      {__DEV__ && (
        <ListGroup>
          <ListRow title="Device check" subtitle="Development builds only" onPress={() => router.push("/device-check")} />
        </ListGroup>
      )}
      {workouts && workouts.length >= 100 && allWorkouts && (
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
  headerButton: { minHeight: minTouch, justifyContent: "center" },
});
