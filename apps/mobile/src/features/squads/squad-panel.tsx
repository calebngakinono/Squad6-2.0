import { nextPeriod } from "@squad-six/shared";
import { useState, type ReactNode } from "react";
import { Alert, Share, StyleSheet, View } from "react-native";
import { Avatar } from "@/components/avatar";
import { Badge } from "@/components/badge";
import { Button } from "@/components/button";
import { CityPicker } from "@/components/city-picker";
import { ListGroup } from "@/components/list-group";
import { ListRow } from "@/components/list-row";
import { T } from "@/components/screen-text";
import { useAvatarPaths } from "@/features/photos/avatars";
import { currentSeason } from "@/lib/today";
import { useTheme } from "@/theme/theme";
import { layout, space } from "@/theme/tokens";
import type { Member, MySquad } from "./api";
import { inviteMessage, inviteReason, RANKED_AT, SQUAD_MAX } from "./invite";
import { SquadPhotoHeader } from "./squad-photo";

type Props = {
  squad: MySquad;
  myUserId: string;
  busy: boolean;
  act: (fn: () => Promise<unknown>) => void;
  actions: {
    remove: (userId: string) => Promise<unknown>;
    makeCaptain: (userId: string) => Promise<unknown>;
    newInviteCode: () => Promise<unknown>;
    leave: () => Promise<unknown>;
    setHomeCity: (cityId: number) => Promise<unknown>;
  };
};

const displayName = (name: string | null) => name ?? "Athlete (no name yet)";

// Everything about the squad that isn't about training: its picture, who is in it and in what role, where it competes, how people
// get in, and the way out.
export function SquadPanel({ squad, myUserId, busy, act, actions }: Props) {
  const isCaptain = squad.myRole === "captain";
  const avatars = useAvatarPaths(squad.members.map((m) => m.userId));
  // The captain first, then everyone else in the order the squad formed.
  const roster = [...squad.members].sort((a, b) => Number(b.role === "captain") - Number(a.role === "captain"));
  const others = squad.members.filter((m) => m.userId !== myUserId);
  const full = squad.members.length >= SQUAD_MAX;

  function confirmLeave() {
    const successor = isCaptain ? others[0] : undefined;
    const detail = !isCaptain
      ? "You can join another squad afterwards."
      : successor
        ? `${displayName(successor.name)} will become captain.`
        : "You're the last athlete, so the squad will be closed.";
    Alert.alert(`Leave ${squad.name}?`, detail, [
      { text: "Stay", style: "cancel" },
      { text: "Leave", style: "destructive", onPress: () => act(actions.leave) },
    ]);
  }

  // The captain manages a teammate from their row: one tap opens the choices, each still confirmed.
  function memberOptions(m: Member) {
    const name = displayName(m.name);
    Alert.alert(name, undefined, [
      {
        text: "Make captain",
        onPress: () =>
          Alert.alert(`Make ${name} captain?`, "You'll become a regular member.", [
            { text: "Cancel", style: "cancel" },
            { text: "Make captain", onPress: () => act(() => actions.makeCaptain(m.userId)) },
          ]),
      },
      {
        text: "Remove from squad",
        style: "destructive",
        onPress: () =>
          Alert.alert(`Remove ${name}?`, "They can ask to join again with the invite code.", [
            { text: "Cancel", style: "cancel" },
            { text: "Remove", style: "destructive", onPress: () => act(() => actions.remove(m.userId)) },
          ]),
      },
      { text: "Cancel", style: "cancel" },
    ]);
  }

  const reason = inviteReason(squad.name, squad.members.length);
  const inviteCard = squad.inviteCode ? (
    <LaneBlock>
      <View style={styles.code}>
        <T variant="heading" tone="textMuted">
          Invite code
        </T>
        <T variant="metric" numeric selectable accessibilityLabel={`Invite code ${squad.inviteCode.split("").join(" ")}`}>
          {squad.inviteCode}
        </T>
      </View>
      {reason && squad.members.length < RANKED_AT ? <T variant="label">{reason}</T> : null}
      <T variant="small" tone="textMuted">
        {full
          ? "The squad is full, so new requests can't be approved."
          : "Athletes who use this code ask to join. The captain approves each request."}
      </T>
      {/* A full squad can't take anyone, so there's nothing to share (the note above says why). */}
      {!full && (
        <Button
          label="Share invite"
          variant="secondary"
          onPress={() => Share.share({ message: inviteMessage(squad.name, squad.inviteCode!) })}
        />
      )}
      {isCaptain && (
        <Button
          label="Get a new code"
          variant="ghost"
          disabled={busy}
          onPress={() =>
            Alert.alert("Replace the invite code?", "The old code stops working right away.", [
              { text: "Cancel", style: "cancel" },
              { text: "Replace", onPress: () => act(actions.newInviteCode) },
            ])
          }
        />
      )}
    </LaneBlock>
  ) : null;

  return (
    <View style={styles.stack}>
      <SquadPhotoHeader squadId={squad.id} name={squad.name} city={squad.city} count={`${squad.members.length} of ${SQUAD_MAX} athletes`} isCaptain={isCaptain} />
      <View style={styles.section}>
        <ListGroup>
          {roster.map((m, i) => {
            const isMe = m.userId === myUserId;
            const manageable = isCaptain && !isMe;
            return (
              <ListRow
                key={m.userId}
                title={displayName(m.name)}
                subtitle={m.city ?? undefined}
                highlighted={isMe}
                divider={i < roster.length - 1}
                leading={<Avatar name={m.name} path={avatars[m.userId] ?? null} size={36} tone={isMe ? "accent" : "raised"} reportable={!isMe} />}
                accessibilityLabel={[displayName(m.name), m.city, isMe && "you", m.role === "captain" && "captain"].filter(Boolean).join(", ")}
                trailing={
                  isMe || m.role === "captain" ? (
                    <View style={styles.badges}>
                      {m.role === "captain" && <Badge label="Captain" />}
                      {isMe && <Badge label="You" tone="accent" />}
                    </View>
                  ) : undefined
                }
                onPress={manageable ? () => memberOptions(m) : undefined}
                disabled={manageable && busy}
                accessibilityHint={manageable ? "Make captain or remove from the squad" : undefined}
              />
            );
          })}
        </ListGroup>
      </View>

      <HomeCityCard squad={squad} isCaptain={isCaptain} busy={busy} act={act} setHomeCity={actions.setHomeCity} />

      {inviteCard}

      <Button label="Leave squad" variant="destructiveGhost" disabled={busy} onPress={confirmLeave} />
    </View>
  );
}

/** A block under a lane line instead of a card: the squad's invite, requests and home city. */
function LaneBlock({ children, ruled = true }: { children: ReactNode; ruled?: boolean }) {
  const t = useTheme();
  return <View style={[styles.block, ruled ? { borderTopColor: t.color.borderStrong } : styles.unruled]}>{children}</View>;
}

const styles = StyleSheet.create({
  block: { paddingTop: space.sm, gap: layout.stackGap },
  // Straight after the roster, whose own bottom line already closes it off.
  unruled: { borderTopWidth: 0, paddingTop: 0 },
  stack: { gap: space.xl },
  section: { gap: layout.headingGap },
  request: { gap: space.sm },
  badges: { flexDirection: "row", gap: space.xs },
  code: { gap: space.xxs },
});

/**
 * Where the squad competes this season, and any change planned for next season. Members can live
 * anywhere; the squad ranks in one city per season. Only the captain can plan a change, and it takes
 * effect on the first day of next season, so a squad can't hop to a weaker city mid-season.
 */
/** "March 1, 2027" from a calendar date. */
const formatDay = (date: string) =>
  new Date(`${date}T12:00:00Z`).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });

function HomeCityCard({
  squad,
  isCaptain,
  busy,
  act,
  setHomeCity,
}: {
  squad: MySquad;
  isCaptain: boolean;
  busy: boolean;
  act: (fn: () => Promise<unknown>) => void;
  setHomeCity: (cityId: number) => Promise<unknown>;
}) {
  const [choosing, setChoosing] = useState(false);
  const home = squad.homeCity;
  // Four seasons a year (2026-12-17): a change starts with the next one.
  const upcoming = nextPeriod(currentSeason());
  const nextSeason = home?.next?.seasonName ?? upcoming.name;
  const startsOn = formatDay(home?.next?.fromDate ?? upcoming.startsOn);

  return (
    <LaneBlock ruled={false}>
      <View style={styles.code}>
        <T variant="heading" tone="textMuted">
          Home city
        </T>
        <T variant="metric">{home?.city ?? squad.city}</T>
      </View>
      <T variant="small" tone="textMuted">
        Your squad ranks here this season. Its athletes can live anywhere.
      </T>
      {home?.next ? <T variant="label">{`From ${home.next.seasonName}: ${home.next.city}`}</T> : null}

      {isCaptain && !choosing && (
        <Button
          label={home?.next ? "Change the plan" : `Change home city for ${nextSeason}`}
          variant="ghost"
          disabled={busy}
          onPress={() => setChoosing(true)}
        />
      )}
      {isCaptain && !choosing && home?.next && home.cityId !== null && (
        <Button
          label={`Stay in ${home.city ?? "this city"}`}
          variant="ghost"
          disabled={busy}
          onPress={() => act(() => setHomeCity(home.cityId!))}
        />
      )}
      {isCaptain && choosing && (
        <View style={styles.request}>
          <CityPicker
            label={`Home city from ${nextSeason}`}
            value={null}
            onChange={(cityId) => {
              if (cityId === null) return;
              setChoosing(false);
              act(() => setHomeCity(cityId));
            }}
          />
          <T variant="small" tone="textMuted">
            {`It takes effect on ${startsOn}, when ${nextSeason} starts. Points stay where they were earned, and you can change or cancel the plan until then.`}
          </T>
          <Button label="Cancel" variant="ghost" onPress={() => setChoosing(false)} />
        </View>
      )}
    </LaneBlock>
  );
}
