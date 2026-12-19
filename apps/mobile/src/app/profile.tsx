import { SEP, workoutOutcome } from "@squad-six/shared";
import { nextAchievement, type AchievementProgress, type MyWorkout, type Progress } from "@squad-six/shared";
import { router, Stack, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { ActivityIndicator, Alert, Pressable, RefreshControl, StyleSheet, View } from "react-native";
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
import { Avatar } from "@/components/avatar";
import { Icon } from "@/components/icon";
import { PressScale } from "@/components/press-scale";
import { choosePhoto, photoErrorMessage, removeMyAvatar, setMyAvatar } from "@/features/photos/api";
import { rememberAvatar, useAvatarPaths } from "@/features/photos/avatars";
import { loadMyWorkouts } from "@/features/history/api";
import { loadMyProgress } from "@/features/progress/api";
import { SeasonCard } from "@/features/progress/season-card";
import { loadSettings } from "@/features/settings/api";
import { currentSeason } from "@/lib/today";
import { useSession } from "@/lib/session";
import { useTheme } from "@/theme/theme";
import { activityLabel, dayLabel, outcomeWord } from "@/features/history/view";
import { fetchScoringStart } from "@/features/workout/transport";
import { formatDuration } from "@/features/workout/machine";
import { layout, minTouch, radius, space, state } from "@/theme/tokens";
import { causeMessage, loadErrorMessage } from "@/lib/errors";
import { AthleteTitle } from "@/components/athlete-title";
import { loadAchievementProgress, loadMyFeatured } from "@/features/achievements/api";
import { TrophyCabinet, useCabinet } from "@/features/achievements/cabinet";

// My profile, opened from my avatar on Home (it was the Me tab until Social took its place): profile
// picture (tap to change), name and city, my season as tiles (points, workouts, goal streak, next
// milestone, the last 12 weeks), my Social profile, then my workouts newest first (tap one for its
// breakdown). Settings is in the header.
/** How many of my workouts Activities shows before "Show all". */
const ACTIVITY_PREVIEW = 5;

export default function ProfileScreen() {
  const { session } = useSession();
  const userId = session!.user.id;
  const season = currentSeason().name;
  const [profile, setProfile] = useState<{ name: string; city: string | null } | null>(null);
  const [progress, setProgress] = useState<Progress | null>(null);
  const [workouts, setWorkouts] = useState<MyWorkout[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  // Activities shows the latest few; the rest is one tap away.
  const [allWorkouts, setAllWorkouts] = useState(false);
  // When points started being awarded here; undefined until read (labels wait for it).
  const [scoringFrom, setScoringFrom] = useState<string | null | undefined>(undefined);
  const cabinet = useCabinet({ kind: "athlete", id: userId });
  const [toward, setToward] = useState<AchievementProgress | null>(null);
  const [featuredId, setFeaturedId] = useState<string | null>(null);
  const next =
    cabinet.cabinet && toward
      ? { achievement: nextAchievement([...cabinet.cabinet.defs.values()], new Set(cabinet.cabinet.earned.map((e) => e.definition_key)), toward), progress: toward }
      : undefined;

  const load = useCallback(async () => {
    try {
      fetchScoringStart().then(setScoringFrom, () => setScoringFrom(null));
      loadSettings(userId).then((s) => setProfile({ name: s.displayName, city: s.city }), () => {});
      loadMyProgress().then(setProgress, () => {});
      loadAchievementProgress().then(setToward, () => {});
      loadMyFeatured(userId).then(setFeaturedId, () => {});
      setWorkouts(await loadMyWorkouts());
      setError(null);
    } catch (e) {
      setError(loadErrorMessage("your workouts", e));
    }
  }, [userId]);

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
      <Stack.Screen options={{ headerShown: true, title: "Profile", headerRight: () => <SettingsButton /> }} />
      <ProfileHeader userId={userId} name={profile?.name ?? ""} city={profile?.city ?? null} />
      {progress && <SeasonCard progress={progress} season={progress.period_name || season} next={next} />}
      <TrophyCabinet
        owner={{ kind: "athlete", id: userId }}
        {...cabinet}
        title="Your trophy cabinet"
        featuredId={featuredId}
        emptyText="Nothing yet. Your first workout that counts for points earns your first achievement."
      />
      <ListGroup>
        <ListRow title="Season recap" subtitle="Your season in numbers, to share" onPress={() => router.push("/recap")} />
        <ListRow
          title="Your Social profile"
          subtitle="Your posts, followers and who you follow"
          onPress={() => router.push({ pathname: "/athlete/[id]", params: { id: userId } })}
        />
      </ListGroup>
      {hasWorkouts && <SectionHeader title="Activities" />}
      {error && <Notice message={error} action={{ label: "Try again", onPress: () => void load() }} />}
      {workouts === null && !error && <Loading label="Loading workouts" />}
      {workouts?.length === 0 && (
        <EmptyState
          title="No workouts yet"
          message="Your finished workouts and the points they earned will show up here."
          action={{ label: "Open your training program", onPress: () => router.push("/strength") }}
        />
      )}
      {workouts && hasWorkouts && (
        <ListGroup>
          {previewRows(workouts, ACTIVITY_PREVIEW, allWorkouts).map((w) => (
            <ListRow
              key={w.id}
              title={activityLabel(w.activity, w.activity_name)}
              subtitle={`${dayLabel(w.local_date, today)}${SEP}${formatDuration(w.active_seconds ?? 0)}${w.origin === "imported" ? `${SEP}Imported` : ""}`}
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
      {workouts && workouts.length >= 100 && allWorkouts && (
        <T variant="small" tone="textMuted" align="center">
          Showing your latest 100 workouts.
        </T>
      )}
    </Screen>
  );
}

/**
 * My profile picture (or initials on accent) with a small camera badge: tap it to take, choose or remove a
 * photo. Then my name and my city (never more precise than the city).
 */
function ProfileHeader({ userId, name, city }: { userId: string; name: string; city: string | null }) {
  const t = useTheme();
  const path = useAvatarPaths([userId])[userId] ?? null;
  const [busy, setBusy] = useState(false);

  async function change() {
    if (busy) return;
    const picked = await choosePhoto({ title: "Profile photo", square: true, canRemove: !!path });
    if (!picked) return;
    setBusy(true);
    try {
      if (picked === "remove") {
        await removeMyAvatar();
        rememberAvatar(userId, null);
      } else {
        rememberAvatar(userId, await setMyAvatar(userId, picked));
      }
    } catch (e) {
      Alert.alert("Couldn't update your photo", photoErrorMessage(e) ?? causeMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={[styles.profile, { backgroundColor: t.color.background }]}>
      <PressScale
        accessibilityRole="button"
        accessibilityLabel={path ? "Your profile photo" : "Add a profile photo"}
        accessibilityHint="Take, choose or remove a photo. Everyone signed in to Squad Six can see it."
        accessibilityState={{ busy }}
        onPress={() => void change()}
      >
        <Avatar name={name || null} path={path} size={84} tone="accent" />
        <View style={[styles.badge, { backgroundColor: t.color.surfaceRaised, borderColor: t.color.background }]}>
          {busy ? <ActivityIndicator size="small" color={t.color.accentText} /> : <Icon name="camera.fill" size={13} color={t.color.accentText} />}
        </View>
      </PressScale>
      <View style={styles.profileText}>
        <T variant="sign" accessibilityRole="header" numberOfLines={2}>
          {name || "You"}
        </T>
        <AthleteTitle userId={userId} />
        {city ? (
          <T variant="label" tone="textMuted">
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
      <T variant="label" tone="text">
        Settings
      </T>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // The header sits edge to edge, on the screen's own ground: the screen's gutter is undone, then put back inside.
  profile: { flexDirection: "row", alignItems: "center", gap: space.md, marginHorizontal: -layout.gutter, paddingHorizontal: layout.gutter, paddingVertical: space.lg },
  badge: {
    position: "absolute",
    right: -2,
    bottom: -2,
    width: 28,
    height: 28,
    borderRadius: radius.pill,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  profileText: { flex: 1, gap: space.xxs },
  headerButton: { minHeight: minTouch, justifyContent: "center" },
});
