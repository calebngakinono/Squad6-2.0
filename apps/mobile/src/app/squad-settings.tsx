import { Stack } from "expo-router";
import { useEffect } from "react";
import { Loading } from "@/components/loading";
import { Notice } from "@/components/notice";
import { Screen } from "@/components/screen";
import { squadApi } from "@/features/squads/api";
import { SquadPanel } from "@/features/squads/squad-panel";
import { useSquad, useSquadAction } from "@/features/squads/use-squad";
import { useSession } from "@/lib/session";
import { openTab } from "@/lib/tab-link";

// The squad's own settings, over the tabs: its picture, members and their roles, home city, invite code, and leaving.
export default function SquadSettingsScreen() {
  const { session } = useSession();
  const userId = session!.user.id;
  const { data, refresh } = useSquad(userId);
  const { busy, act } = useSquadAction(() => refresh(false));
  const squad = data?.home?.kind === "in-squad" ? data.home.squad : null;
  // I have left, or the captain removed me: there is nothing to set here any more.
  const gone = data?.home?.kind === "no-squad";
  useEffect(() => {
    if (gone) openTab("/squad");
  }, [gone]);
  return (
    <Screen header>
      <Stack.Screen options={{ headerShown: true, title: "Squad settings" }} />
      {squad ? <SquadPanel squad={squad} myUserId={userId} busy={busy} act={(fn) => void act(fn)} actions={squadApi} /> : data?.error ? <Notice message={data.error} action={{ label: "Try again", onPress: () => void refresh() }} /> : <Loading label="Loading your squad" fill />}
    </Screen>
  );
}
