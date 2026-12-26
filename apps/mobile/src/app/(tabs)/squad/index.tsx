import { router } from "expo-router";
import { RefreshControl, StyleSheet, View } from "react-native";
import { IconButton } from "@/components/icon-button";
import { Loading } from "@/components/loading";
import { Notice } from "@/components/notice";
import { PictureHeader, usePictureHeader } from "@/components/picture-header";
import { Screen } from "@/components/screen";
import { Segmented } from "@/components/segmented";
import { useChallenges } from "@/features/challenges/challenges-panel";
import { ChatButton } from "@/features/chat/chat-button";
import { trainingState } from "@/features/home/presentation";
import { useAvatarPaths } from "@/features/photos/avatars";
import { seekingWords } from "@/features/squads/joining";
import { NoSquad } from "@/features/squads/no-squad";
import { SquadOverview } from "@/features/squads/overview";
import { SquadTop } from "@/features/squads/squad-top";
import { lampsOf, rosterToday, squadTodayLine } from "@/features/squads/today";
import { useSquad, useSquadAction } from "@/features/squads/use-squad";
import { useGymToday } from "@/features/strength/today";
import { stateOf } from "@/features/workout/machine";
import { useWorkout } from "@/features/workout/use-workout";
import { useSession } from "@/lib/session";
import { useTabChoice } from "@/lib/tab-link";
import { Field } from "@/theme/theme";
import { palette } from "@/theme/tokens";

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
  const challenges = useChallenges();
  const [asked, choose] = useTabChoice((link) => link.view);
  const view = asked === "challenges" ? "challenges" : "squad";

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

  return (
    <Screen
      header="picture"
      aboveTabBar
      onScroll={onScroll}
      footer={view === "challenges" ? challenges.footer : undefined}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={() => void Promise.all([refresh(), challenges.load()])} tintColor={palette.field.accent} progressViewOffset={top} />
      }
    >
      <PictureHeader
        closed={closed}
        title={named ? (title ?? "Squad") : ""}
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
        <SquadTop title={title} squad={squad} lamps={home ? lampsOf(roster) : null} dawn={trained > 1 && trained === roster.length} line={line} today={today} header={top} onWords={onWords} />
        <Segmented
          label="Squad sections"
          options={[
            { value: "squad", label: "Squad" },
            { value: "challenges", label: "Challenges" },
          ]}
          value={view}
          onChange={choose}
        />
      </View>
      {view === "challenges" ? (
        challenges.content
      ) : (
        <>
          {data?.error ? <Notice message={data.error} tone={data.offline ? "info" : "danger"} action={{ label: "Try again", onPress: retry }} /> : null}
          {data ? null : <Loading label="Loading your squad" />}
          {squad && data ? <SquadOverview squad={squad} data={data} roster={roster} avatars={avatars} userId={userId} today={today} busy={busy} act={act} /> : null}
          {home?.kind === "no-squad" ? <NoSquad asked={home.pending} today={today} busy={busy} act={act} /> : null}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  buttons: { flexDirection: "row" },
});
