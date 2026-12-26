import { joinParts, spoken } from "@squad-six/shared";
import { router } from "expo-router";
import { Alert, StyleSheet, useWindowDimensions, View } from "react-native";
import { Avatar } from "@/components/avatar";
import { IconButton } from "@/components/icon-button";
import { NameMarks, useNameMarkLabels } from "@/components/name-marks";
import { PressScale } from "@/components/press-scale";
import { T } from "@/components/screen-text";
import { useAvatarPaths } from "@/features/photos/avatars";
import { firstName } from "@/features/goals/view";
import { chooseAction } from "@/lib/action-sheet";
import { layout, size, space, state } from "@/theme/tokens";
import { squadApi, type Member, type MySquad } from "./api";
import { SQUAD_MAX } from "./invite";
import type { Act } from "./use-squad";
import { inOrder, memberFacts, nameOf } from "./view";

type Props = { squad: MySquad; userId: string; today: string; busy: boolean; act: Act };

/** Who is in the squad, where they live and since when they are here. The captain hands over or removes somebody from here. */
export function SquadPeople({ squad, userId, today, busy, act }: Props) {
  const ids = squad.members.map((m) => m.userId);
  const photos = useAvatarPaths(ids);
  const marks = useNameMarkLabels(ids);
  const now = new Date(`${today}T12:00:00`);
  // Large words stand under each other, the captain's too.
  const large = useWindowDimensions().fontScale > layout.largeText;
  return (
    <>
      <View style={styles.heading}>
        <T variant="heading" accessibilityRole="header" style={styles.grow}>
          Athletes
        </T>
        <T variant="label" tone="textMuted" numeric>
          {`${squad.members.length} of ${SQUAD_MAX}`}
        </T>
      </View>
      {inOrder(squad.members).map((m) => {
        const mine = m.userId === userId;
        const captain = m.role === "captain";
        const facts = memberFacts(m, now);
        return (
          <View key={m.userId} style={styles.row}>
            <PressScale
              accessibilityRole="button"
              accessibilityLabel={spoken([mine ? "You" : nameOf(m), captain && "captain", marks[m.userId], ...facts].filter(Boolean).join(", "))}
              accessibilityHint="Opens the profile"
              onPress={() => (mine ? router.push("/profile") : router.push({ pathname: "/athlete/[id]", params: { id: m.userId } }))}
              style={({ pressed }) => [styles.person, pressed && { opacity: state.pressedOpacity }]}
            >
              <Avatar name={m.name} path={photos[m.userId]} size={size.avatar.member} tone={mine ? "accent" : "raised"} />
              <View style={styles.grow}>
                <View style={styles.named}>
                  <T variant="headline" tone={mine ? "accent" : "text"} style={styles.shrink}>
                    {nameOf(m)}
                  </T>
                  <NameMarks userId={m.userId} />
                  {captain && !large ? (
                    <T variant="label" tone="textMuted" align="right" style={styles.role}>
                      Captain
                    </T>
                  ) : null}
                </View>
                <T variant="small" tone="textMuted">
                  {large ? [captain && "Captain", ...facts].filter(Boolean).join("\n") : joinParts(...facts)}
                </T>
              </View>
            </PressScale>
            {squad.myRole === "captain" && !mine ? (
              <View style={styles.more}>
                <IconButton icon="ellipsis" label={`Options for ${nameOf(m)}`} disabled={busy} onPress={() => void manage(m, act)} />
              </View>
            ) : null}
          </View>
        );
      })}
    </>
  );
}

/** What the captain can do about somebody. Each of the two asks once more. */
async function manage(member: Member, act: Act) {
  const name = nameOf(member);
  const short = firstName(member.name);
  const choice = await chooseAction(name, [
    { label: "Make captain", value: "captain" as const },
    { label: "Remove from squad", value: "remove" as const, destructive: true },
  ]);
  if (choice === "captain") {
    Alert.alert(`Make ${name} captain?`, `You stay in the squad. From then on ${short} decides who joins, and only ${short} can hand it back.`, [
      { text: "Cancel", style: "cancel" },
      { text: "Make captain", onPress: () => void act(() => squadApi.makeCaptain(member.userId)) },
    ]);
  }
  if (choice === "remove") {
    Alert.alert(`Remove ${name}?`, `${short} keeps their points, and the squad keeps what they earned for it. They can ask to join again with the invite code.`, [
      { text: "Cancel", style: "cancel" },
      { text: "Remove", style: "destructive", onPress: () => void act(() => squadApi.remove(member.userId)) },
    ]);
  }
}

const styles = StyleSheet.create({
  heading: { flexDirection: "row", alignItems: "baseline", gap: space.md, paddingVertical: space.sm },
  grow: { flex: 1 },
  row: { flexDirection: "row", alignItems: "center" },
  person: { flex: 1, flexDirection: "row", alignItems: "center", gap: space.md, minHeight: size.avatar.member + space.md, paddingVertical: space.sm },
  named: { flexDirection: "row", alignItems: "center", gap: space.xs },
  shrink: { flexShrink: 1 },
  role: { flexGrow: 1 },
  // The dots end where the words above them do; what can be touched around them reaches into the gutter.
  more: { marginRight: -space.inset },
});
