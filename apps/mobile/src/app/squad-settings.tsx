import { router, Stack } from "expo-router";
import { Alert, RefreshControl } from "react-native";
import { Button } from "@/components/button";
import { ListRow } from "@/components/list-row";
import { Loading } from "@/components/loading";
import { Notice } from "@/components/notice";
import { Ruled } from "@/components/ruled";
import { Screen } from "@/components/screen";
import { squadApi } from "@/features/squads/api";
import { HomeCity } from "@/features/squads/home-city";
import { InviteCode } from "@/features/squads/invite-code";
import { SquadPeople } from "@/features/squads/people";
import { SquadIdentity } from "@/features/squads/squad-photo";
import { useMySquad, useSquadAction } from "@/features/squads/use-squad";
import { leavingWords } from "@/features/squads/view";
import { useSession } from "@/lib/session";
import { useTheme } from "@/theme/theme";
import { space } from "@/theme/tokens";

// Everything about my squad that isn't about training: who it is, its people, the way in, where it competes, and the way out.
export default function SquadSettingsScreen() {
  const { color } = useTheme();
  const { session } = useSession();
  const userId = session!.user.id;
  const { data, squad, today, refresh, refreshing } = useMySquad(userId);
  const { busy, act } = useSquadAction(() => refresh(false));
  return (
    <Screen header refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} tintColor={color.accentText} />}>
      <Stack.Screen options={{ headerShown: true, title: "Squad settings" }} />
      {data?.error ? <Notice message={data.error} tone={data.offline ? "info" : "danger"} action={{ label: "Try again", onPress: () => void refresh() }} /> : null}
      {data ? null : <Loading label="Loading your squad" fill />}
      {squad ? (
        <>
          <SquadIdentity squad={squad} captain={squad.myRole === "captain"} />
          <Ruled>
            <SquadPeople squad={squad} userId={userId} today={today} busy={busy} act={act} />
          </Ruled>
          <Ruled gap={space.inset}>
            <InviteCode squad={squad} busy={busy} act={act} />
          </Ruled>
          <Ruled gap={space.md}>
            <HomeCity squad={squad} busy={busy} act={act} />
          </Ruled>
          <Ruled>
            <ListRow title="Squad commitments" subtitle="What you have agreed on" onPress={() => router.push("/squad-commitments")} />
            <ListRow title="Notifications" subtitle="Messages, workouts and reminders" onPress={() => router.push("/notification-settings")} />
            <ListRow title="Public page" subtitle="Followers, trophies and posts" divider={false} onPress={() => router.push({ pathname: "/squad-page/[id]", params: { id: squad.id } })} />
          </Ruled>
          <Ruled>
            <Button
              label="Leave squad"
              variant="destructiveGhost"
              disabled={busy}
              onPress={() =>
                Alert.alert(`Leave ${squad.name}?`, leavingWords(squad, userId), [
                  { text: "Stay", style: "cancel" },
                  { text: "Leave", style: "destructive", onPress: () => void act(squadApi.leave) },
                ])
              }
            />
          </Ruled>
        </>
      ) : null}
    </Screen>
  );
}
