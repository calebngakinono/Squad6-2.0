import { router, useFocusEffect } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useCallback, useEffect, useRef, useState } from "react";
import { Alert, Platform, RefreshControl, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ListRow } from "@/components/list-row";
import { Skeleton } from "@/components/loading";
import { Notice } from "@/components/notice";
import { AbovePicture } from "@/components/picture-header";
import { Screen } from "@/components/screen";
import { Announcement } from "@/features/home/announcement";
import { competition, trainingState } from "@/features/home/presentation";
import { NoSquad, Recent, SquadSection, Standings, WeeklyGoal } from "@/features/home/sections";
import { TrainingHeader } from "@/features/home/training-header";
import { useHome } from "@/features/home/use-home";
import { takeRouteAfterOnboarding } from "@/features/onboarding/next-route";
import { useAvatarPaths } from "@/features/photos/avatars";
import { squadApi } from "@/features/squads/api";
import { squadErrorMessage } from "@/features/squads/errors";
import { readPendingInvite } from "@/features/squads/pending-invite";
import { useGymToday } from "@/features/strength/today";
import { FoundWorkouts } from "@/features/workout/import/found-workouts";
import { usePendingImports } from "@/features/workout/import/store";
import { stateOf } from "@/features/workout/machine";
import { useWorkout } from "@/features/workout/use-workout";
import { useSession } from "@/lib/session";
import { currentSeason } from "@/lib/today";
import { seasonPrint } from "@/theme/seasons";
import { Field, useTheme } from "@/theme/theme";
import { layout, palette, space } from "@/theme/tokens";

export default function HomeScreen() {
  const { session } = useSession();
  return session ? <Home key={session.user.id} userId={session.user.id} /> : null;
}

function Home({ userId }: { userId: string }) {
  const { color, mode: appearance } = useTheme();
  const insets = useSafeAreaInsets();
  const gym = useGymToday(userId);
  const snapshot = useWorkout();
  const found = usePendingImports(userId);
  const { data, today, restored, refresh, refreshing } = useHome(userId);
  const [busy, setBusy] = useState(false);
  const [focused, setFocused] = useState(false);
  const headerHeight = useRef(0);
  const [pastHeader, setPastHeader] = useState(false);
  const squad = data?.home?.kind === "in-squad" ? data.home.squad : null;
  const me = data?.goals?.find((g) => g.is_me);
  const avatars = useAvatarPaths([userId, ...(squad?.members ?? []).map((m) => m.userId)]);
  const mode = trainingState(restored && snapshot.ready, snapshot.workout ? stateOf(snapshot.workout.events) : null, gym?.day.kind);
  const results = competition(data?.athletes ?? null, data?.squads ?? null, data?.progress ?? null, squad?.id, currentSeason().id);

  // A saved invite takes priority over the action selected during account setup. The invite's own link may have
  // opened Join already, over this screen: navigate keeps to that one, push would add a second.
  useEffect(() => {
    const next = takeRouteAfterOnboarding();
    readPendingInvite().then((code) => {
      if (code) router.navigate({ pathname: "/join", params: { code } });
      else if (next === "/join" || next === "/create-squad") router.push(next);
    });
  }, []);

  useFocusEffect(useCallback(() => {
    setFocused(true);
    return () => setFocused(false);
  }, []));

  async function cancelRequest(id: string) {
    setBusy(true);
    try {
      await squadApi.cancelRequest(id);
      await refresh(false);
    } catch (error) {
      Alert.alert("Couldn’t cancel request", squadErrorMessage(error as { message?: string } | null));
    } finally {
      setBusy(false);
    }
  }

  const divider = [styles.divider, { borderTopColor: color.border }];
  const retry = () => void refresh();
  return (
    <Screen aboveTabBar
      contentStyle={styles.content}
      onScroll={appearance === "light" ? (event) => setPastHeader(event.nativeEvent.contentOffset.y > headerHeight.current - insets.top / 2) : undefined}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={retry} tintColor={palette.field.accent}
        progressViewOffset={insets.top} />}
    >
      {focused ? <StatusBar style={appearance === "light" && pastHeader ? "dark" : "light"} /> : null}
      <Field>
        <View style={[styles.hero, appearance === "light" && styles.light]} onLayout={(e) => { headerHeight.current = e.nativeEvent.layout.height; }}>
          <TrainingHeader gym={gym} snapshot={snapshot} mode={mode} print={seasonPrint(results.period.id)}
            name={me?.display_name ?? squad?.members.find((m) => m.userId === userId)?.name ?? null}
            photo={avatars[userId]} inset={insets.top} today={today} />
        </View>
      </Field>
      <AbovePicture top={insets.top} refreshing={refreshing} />
      <FoundWorkouts list={found} />
      {data ? <Announcement awards={data.awards ?? []} recap={data.recap} periods={results.noCity ? [] : (data.decided ?? [])} squad={squad?.name ?? null} /> : null}
      {data?.error ? <Notice message={data.error} tone={data.offline ? "info" : "danger"} action={{ label: "Try again", onPress: retry }} /> : null}
      {!data ? <Skeleton label="Loading goals, squad and standings" /> : null}
      {data && me ? <WeeklyGoal me={me} history={data.history} progress={data.progress} today={today} /> : null}
      {data?.goals && !me ? <ListRow title="Weekly goal" subtitle="Review your commitment" onPress={() => router.push("/settings")} divider={false} /> : null}
      {data && squad ? (
        <View style={divider}>
          <SquadSection squad={squad} avatars={avatars} userId={userId} mode={mode} activity={data.activity} today={today} />
        </View>
      ) : null}
      {data?.home?.kind === "no-squad" ? (
        <View style={divider}>
          <NoSquad pending={data.home.pending} today={today} busy={busy} cancel={(id) => void cancelRequest(id)} />
        </View>
      ) : null}
      {data && (data.athletes || data.progress || results.squad) ? (
        <View style={divider}>
          <Standings results={results} today={today} progress={data.progress} />
        </View>
      ) : null}
      {data?.home?.kind === "no-squad" && data.history?.length ? <View style={divider}><Recent history={data.history} /></View> : null}
      {restored && Platform.OS === "ios" && snapshot.health.available && !snapshot.health.connected ? (
        <View style={divider}>
          <ListRow title="Apple Health" subtitle="Connect in Settings to import workouts" divider={false} onPress={() => router.push("/settings")} />
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingTop: 0, gap: space.md, alignSelf: "center", width: "100%", maxWidth: layout.maxWidth },
  hero: { backgroundColor: palette.field.background, marginHorizontal: -layout.gutter, paddingHorizontal: layout.gutter },
  light: { paddingBottom: space.lg },
  divider: { borderTopWidth: 1, paddingTop: space.inset },
});
