import { router } from "expo-router";
import { useEffect, useState, type ReactNode } from "react";
import { RefreshControl, StyleSheet, View } from "react-native";
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from "react-native-reanimated";
import { Button } from "@/components/button";
import { IconButton } from "@/components/icon-button";
import { Loading } from "@/components/loading";
import { Notice } from "@/components/notice";
import { PictureHeader, usePictureHeader } from "@/components/picture-header";
import { Screen } from "@/components/screen";
import { Segmented } from "@/components/segmented";
import { joinChallenges } from "@/features/challenges/api";
import { Climb } from "@/features/challenges/climb";
import { joinErrorMessage, joining, joinLabel, levelsOf, weekWords } from "@/features/challenges/view";
import { WeekChallenges } from "@/features/challenges/week";
import { ChatButton } from "@/features/chat/chat-button";
import { trainingState } from "@/features/home/presentation";
import { useAvatarPaths } from "@/features/photos/avatars";
import { useUnitSystem } from "@/features/settings/units";
import { seekingWords } from "@/features/squads/joining";
import { NoSquad } from "@/features/squads/no-squad";
import { SquadOverview } from "@/features/squads/overview";
import { SquadTop } from "@/features/squads/squad-top";
import { lampsOf, rosterToday, squadTodayLine } from "@/features/squads/today";
import { useSquad, useSquadAction } from "@/features/squads/use-squad";
import { useGymToday } from "@/features/strength/today";
import { stateOf } from "@/features/workout/machine";
import { useWorkout } from "@/features/workout/use-workout";
import { haptic } from "@/lib/haptics";
import { useSession } from "@/lib/session";
import { useTabChoice } from "@/lib/tab-link";
import { Field } from "@/theme/theme";
import { layout, motion, palette } from "@/theme/tokens";

export default function SquadScreen() {
  const { session } = useSession();
  return session ? <Squad key={session.user.id} userId={session.user.id} /> : null;
}

// The Squad tab: the squad itself under its lanterns, and this week's challenges, which need no squad. A link can name one of the
// two (`?view=challenges`).
function Squad({ userId }: { userId: string }) {
  const { top, closed, named, onWords, onScroll } = usePictureHeader();
  const gym = useGymToday(userId);
  const { ready, workout } = useWorkout();
  const { data, today, refresh, refreshing } = useSquad(userId);
  const { busy, act } = useSquadAction(() => refresh(false));
  const { busy: signing, act: sign } = useSquadAction(() => refresh(false), joinErrorMessage);
  const miles = useUnitSystem() === "us";
  const [asked, choose] = useTabChoice((link) => link.view);
  const week = asked === "challenges";
  // The week's picture is there from the first time somebody looks at it. Going back and forth doesn't start it over.
  const [climb, setClimb] = useState<"at once" | "later" | null>(week ? "at once" : null);
  if (week && !climb) setClimb("later");

  const home = data?.home;
  const squad = home?.kind === "in-squad" ? home.squad : null;
  const activity = data?.activity ?? null;
  const avatars = useAvatarPaths([userId, ...(squad?.members ?? []).map((m) => m.userId), ...(activity ?? []).map((r) => r.user_id)]);
  const state = trainingState(ready, workout ? stateOf(workout.events) : null, gym?.day.kind);
  const { roster, trained } = rosterToday(squad?.members ?? [{ userId, name: null }], { userId, avatars, activity, today, state });
  const seeking = home?.kind === "no-squad" ? seekingWords(home.pending) : null;
  const title = squad?.name ?? seeking?.title ?? (data ? "Your squad" : null);
  const line = squad ? (activity ? (squadTodayLine(trained, roster.length) ?? "You’re the first one here") : squad.city) : (seeking?.line ?? null);
  const retry = () => void refresh();

  const challenges = data?.challenges ?? null;
  const tiered = challenges?.find((c) => c.kind === "individual_tiered");
  const words = challenges ? weekWords(challenges, miles, new Date()) : { title: null, line: null };
  const { in: mine, open } = joining(challenges ?? []);
  const join = () =>
    open
      ? void sign(async () => {
          await joinChallenges(
            open.challenges.map((c) => c.challenge_id),
            open.week,
          );
          haptic.success();
        })
      : undefined;

  return (
    <Screen
      header="picture"
      aboveTabBar
      onScroll={onScroll}
      footer={
        // One button for the page: this week while it is open. The next one only leads for somebody who isn't in this one.
        week && open && (open.week === "current" || !mine) ? (
          <Button label={joinLabel(open.challenges.map((c) => c.title), open.week)} variant="primary" busy={signing} onPress={join} />
        ) : undefined
      }
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={retry} tintColor={palette.field.accent} progressViewOffset={top} />}
    >
      <PictureHeader
        closed={closed}
        title={named ? (week ? "Challenges" : (title ?? "Squad")) : ""}
        headerRight={
          squad
            ? () => (
                <Field on={!closed}>
                  <View style={styles.buttons}>
                    <ChatButton />
                    <IconButton icon="ellipsis" label="Squad settings" onPress={() => router.push("/squad-settings")} />
                  </View>
                </Field>
              )
            : undefined
        }
      />
      <View>
        <View style={styles.tops}>
          <View style={styles.top} accessibilityElementsHidden={week} importantForAccessibility={week ? "no-hide-descendants" : "auto"}>
            <SquadTop title={title} squad={squad} lamps={home ? lampsOf(roster) : null} dawn={trained > 1 && trained === roster.length} line={line} today={today} header={top} onWords={onWords} />
          </View>
          {climb ? (
            <Over shown={week} atOnce={climb === "at once"}>
              <Climb today={today} levels={tiered ? levelsOf(tiered, miles) : null} {...words} header={top} />
            </Over>
          ) : null}
        </View>
        <Segmented
          label="Squad sections"
          options={[
            { value: "squad", label: "Squad" },
            { value: "challenges", label: "Challenges" },
          ]}
          value={week ? "challenges" : "squad"}
          onChange={choose}
        />
      </View>
      {data?.error ? <Notice message={data.error} tone={data.offline ? "info" : "danger"} action={{ label: "Try again", onPress: retry }} /> : null}
      {data ? null : <Loading label={week ? "Loading this week’s challenges" : "Loading your squad"} />}
      {week ? (
        challenges ? <WeekChallenges challenges={challenges} today={today} miles={miles} busy={signing} onJoin={join} onSquad={() => choose("squad")} /> : null
      ) : (
        <>
          {squad && data ? <SquadOverview squad={squad} data={data} roster={roster} avatars={avatars} userId={userId} today={today} busy={busy} act={act} /> : null}
          {home?.kind === "no-squad" ? <NoSquad asked={home.pending} today={today} busy={busy} act={act} /> : null}
        </>
      )}
    </Screen>
  );
}

/** What covers the squad's picture while it is shown. */
function Over({ shown, atOnce, children }: { shown: boolean; atOnce: boolean; children: ReactNode }) {
  const calm = useReducedMotion();
  const there = useSharedValue(atOnce ? 1 : 0);
  useEffect(() => {
    const to = shown ? 1 : 0;
    there.set(calm ? to : withTiming(to, { duration: motion.duration.base }));
  }, [shown, calm, there]);
  const cover = useAnimatedStyle(() => ({ opacity: there.get() }));
  return (
    <Animated.View style={[styles.over, cover]} pointerEvents={shown ? "auto" : "none"} accessibilityElementsHidden={!shown} importantForAccessibility={shown ? "auto" : "no-hide-descendants"}>
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  buttons: { flexDirection: "row" },
  // Both in the same place and as tall as the taller one, so that what is below doesn't move from one to the other.
  tops: { flexDirection: "row", marginHorizontal: -layout.gutter, backgroundColor: palette.field.background },
  top: { width: "100%", paddingHorizontal: layout.gutter },
  over: { width: "100%", marginLeft: "-100%" },
});
