import { hasCommitments } from "@squad-six/shared";
import { router, Stack } from "expo-router";
import { useEffect, useEffectEvent, useRef, useState, type ComponentRef } from "react";
import { RefreshControl, StyleSheet, useWindowDimensions, View } from "react-native";
import { Avatar } from "@/components/avatar";
import { Button } from "@/components/button";
import { EmptyState } from "@/components/empty-state";
import { Land } from "@/components/enter";
import { IconButton } from "@/components/icon-button";
import { useReveal } from "@/components/in-sight";
import { Loading } from "@/components/loading";
import { Notice } from "@/components/notice";
import { Ruled } from "@/components/ruled";
import { Screen } from "@/components/screen";
import { T } from "@/components/screen-text";
import { firstName } from "@/features/goals/view";
import { useAvatarPaths } from "@/features/photos/avatars";
import type { Member } from "@/features/squads/api";
import { CommitmentsText } from "@/features/squads/commitments";
import { agreeToCommitments } from "@/features/squads/commitments-api";
import { useMySquad, useSquadAction } from "@/features/squads/use-squad";
import { mustRead, whoAgreed } from "@/features/squads/view";
import { haptic } from "@/lib/haptics";
import { useSession } from "@/lib/session";
import { useTheme } from "@/theme/theme";
import { layout, size, space } from "@/theme/tokens";

// What my squad has agreed on, all of it, and who has said yes. A change asks everybody to read it here and agree again; not
// agreeing changes nothing.
export default function SquadCommitmentsScreen() {
  const { color } = useTheme();
  const { session } = useSession();
  const userId = session!.user.id;
  const { data, squad, refresh, refreshing } = useMySquad(userId);
  const { busy, act } = useSquadAction(() => refresh(false));
  const [justAgreed, setJustAgreed] = useState(false);
  const captain = squad?.myRole === "captain";
  const read = squad && data?.commitments;
  const c = read?.commitments;
  const asked = squad && c && mustRead(squad, c, userId);

  const agree = (version: number) =>
    void act(async () => {
      await agreeToCommitments(version);
      haptic.success();
      setJustAgreed(true);
    });

  return (
    <Screen
      header
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} tintColor={color.accentText} />}
      footer={asked ? <Button label="I agree" busy={busy} onPress={() => agree(c.version)} /> : undefined}
    >
      <Stack.Screen
        options={{
          headerShown: true,
          title: "Squad commitments",
          headerRight: captain && c ? () => <IconButton icon="square.and.pencil" label="Change commitments" onPress={() => router.push("/edit-commitments")} /> : undefined,
        }}
      />
      {data?.error ? <Notice message={data.error} tone={data.offline ? "info" : "danger"} action={{ label: "Try again", onPress: () => void refresh() }} /> : null}
      {data ? null : <Loading label="Loading your squad’s commitments" fill />}
      {read && c && hasCommitments(c, read.rules) ? (
        <>
          <CommitmentsText {...read} each="of us" reportable={!captain} />
          <Ruled>
            <Signed all={squad.members.length} members={whoAgreed(squad.members, c.version, userId)} userId={userId} landed={justAgreed} />
          </Ruled>
        </>
      ) : read ? (
        <EmptyState
          scene="no_commitments"
          title="Nothing agreed yet"
          message={captain ? "How often each of you trains, which days you meet, and a few rules of your own." : "Your captain can set up how often you train, which days you meet, and a few rules."}
          action={captain ? { label: "Set up commitments", onPress: () => router.push("/edit-commitments") } : undefined}
        />
      ) : null}
    </Screen>
  );
}

/** Whoever has agreed, with their face. How many are missing is a number, never a name. */
function Signed({ all, members, userId, landed }: { all: number; members: readonly Member[]; userId: string; landed: boolean }) {
  const photos = useAvatarPaths(members.map((m) => m.userId));
  const large = useWindowDimensions().fontScale > layout.largeText;
  const section = useRef<ComponentRef<typeof View>>(null);
  const reveal = useReveal();
  const show = useEffectEvent(() => reveal(section.current));
  // Whoever has just agreed sees their own face join the others.
  const joined = landed && members.some((m) => m.userId === userId);
  useEffect(() => {
    if (joined) show();
  }, [joined]);
  return (
    <View ref={section} style={styles.signed}>
      <View style={styles.heading}>
        <T variant="heading" accessibilityRole="header">
          {members.length >= all ? "All of you agreed" : `${members.length} of ${all} agreed`}
        </T>
        <T variant="small" tone="textMuted">
          Your own agreement, with no effect on points.
        </T>
      </View>
      <View style={styles.people}>
        {members.map((m) => {
          const mine = m.userId === userId;
          return (
            <Land key={m.userId} now={mine && landed} style={[styles.person, large && styles.wide]}>
              <Avatar name={m.name} path={photos[m.userId]} size={size.avatar.member} tone={mine ? "accent" : "raised"} />
              <T variant="caption" numberOfLines={1} style={styles.name}>
                {mine ? "You" : firstName(m.name)}
              </T>
            </Land>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  signed: { gap: space.md },
  heading: { gap: space.xxs, paddingTop: space.sm },
  people: { flexDirection: "row", flexWrap: "wrap", rowGap: space.md },
  person: { width: "16.66%", alignItems: "center", gap: space.sm },
  wide: { width: "33.33%" },
  name: { maxWidth: "96%" },
});
