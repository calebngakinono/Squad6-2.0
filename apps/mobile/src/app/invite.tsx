import { seasonTypeOf } from "@squad-six/shared";
import { Stack } from "expo-router";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { Button } from "@/components/button";
import { EmptyState } from "@/components/empty-state";
import { Loading } from "@/components/loading";
import { Notice } from "@/components/notice";
import { Screen } from "@/components/screen";
import { T } from "@/components/screen-text";
import { SheetClose } from "@/components/sheet-close";
import { inviteMessage, SQUAD_MAX, whoDecides } from "@/features/squads/invite";
import { InvitePoster } from "@/features/squads/invite-poster";
import { useMySquad } from "@/features/squads/use-squad";
import { useSession } from "@/lib/session";
import { useSharePicture } from "@/lib/share-image";
import { layout, space } from "@/theme/tokens";

/** The picture takes this much of the screen's height at most, so the ways to send it are on the screen as well. */
const SHARE = 0.58;

// Brings somebody into the squad: a picture of it with the code on it, and the link that opens the app.
export default function InviteScreen() {
  const { session } = useSession();
  const { width, height } = useWindowDimensions();
  const { data, squad, today, refresh } = useMySquad(session!.user.id);
  const { picture, busy, share } = useSharePicture();
  const full = !!squad && squad.members.length >= SQUAD_MAX;
  const code = full ? null : squad?.inviteCode;
  const wide = Math.min(width, layout.modalWidth) - 2 * layout.gutter;
  const file = `${squad?.name} invitation`;
  return (
    <Screen
      header
      footer={
        code ? (
          <>
            <Button label="Send invitation" icon="square.and.arrow.up" busy={busy === "message"} disabled={busy === "picture"} onPress={() => share(file, inviteMessage(squad!.name, code))} />
            <Button label="Only the picture" variant="secondary" busy={busy === "picture"} disabled={busy === "message"} onPress={() => share(file)} />
          </>
        ) : undefined
      }
    >
      <Stack.Screen options={{ title: "Invite athletes", headerLeft: () => <SheetClose label="Close" /> }} />
      {data?.error && !squad ? <Notice message={data.error} tone={data.offline ? "info" : "danger"} action={{ label: "Try again", onPress: () => void refresh() }} /> : null}
      {data ? null : <Loading label="Loading your squad" />}
      {squad && code ? (
        <View style={styles.middle}>
          <InvitePoster
            squad={squad}
            code={code}
            members={squad.members.length}
            weekly={data?.commitments?.commitments?.weekly_workouts ?? null}
            season={seasonTypeOf(today)}
            width={Math.round(Math.min(wide, height * SHARE * 0.8))}
            picture={picture}
          />
          <T variant="small" tone="textSecondary" align="center">
            {whoDecides(squad.myRole === "captain")}
          </T>
        </View>
      ) : full ? (
        <EmptyState title="Your squad is full" message="All six places are taken. When one opens up, you can invite somebody from here." />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  middle: { flexGrow: 1, alignItems: "center", justifyContent: "center", gap: space.inset },
});
