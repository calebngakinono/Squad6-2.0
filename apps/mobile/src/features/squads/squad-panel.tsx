import { SEP } from "@squad-six/shared";
import { useState, type ReactNode } from "react";
import { Alert, Share, StyleSheet, View } from "react-native";
import { Badge } from "@/components/badge";
import { Button } from "@/components/button";
import { ButtonRow } from "@/components/button-row";
import { CityPicker } from "@/components/city-picker";
import { ListGroup } from "@/components/list-group";
import { ListRow } from "@/components/list-row";
import { T } from "@/components/screen-text";
import { SectionHeader } from "@/components/section-header";
import { useTheme } from "@/theme/theme";
import { layout, space } from "@/theme/tokens";
import type { Member, MySquad } from "./api";
import { inviteMessage, inviteReason, RANKED_AT, SQUAD_MAX } from "./invite";
import { requestMemberSince, requestPlace, requestSeason } from "./request-view";
import { SquadPhotoHeader } from "./squad-photo";

type Props = {
  squad: MySquad;
  myUserId: string;
  busy: boolean;
  act: (fn: () => Promise<unknown>) => void;
  /**
   * requests: the captain's "Waiting to join" list, which needs action, so Home shows it near the top.
   * invite: the invite code card on its own, first on the Squad tab while the squad is too small to rank.
   * manage: members, invite code (unless shown first) and leave, at the bottom of the Squad tab.
   */
  part: "requests" | "invite" | "manage";
  actions: {
    decide: (id: string, approve: boolean) => Promise<unknown>;
    remove: (userId: string) => Promise<unknown>;
    makeCaptain: (userId: string) => Promise<unknown>;
    newInviteCode: () => Promise<unknown>;
    leave: () => Promise<unknown>;
    setHomeCity: (cityId: number) => Promise<unknown>;
  };
};

const displayName = (name: string | null) => name ?? "Athlete (no name yet)";

// The squad parts of two tabs: join requests (captain) near the top of Home; members, invite code and
// leave at the bottom of the Squad tab.
// The squad's name is already the screen title; Members repeats it under the squad photo, which the
// captain sets there.
/** The Squad tab shows the invite card first while the squad still needs members to be ranked. */
export const inviteFirst = (squad: MySquad) => !!squad.inviteCode && squad.members.length < RANKED_AT;

export function SquadPanel({ squad, myUserId, busy, act, part, actions }: Props) {
  const isCaptain = squad.myRole === "captain";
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
        <T variant="display" numeric selectable accessibilityLabel={`Invite code ${squad.inviteCode.split("").join(" ")}`}>
          {squad.inviteCode}
        </T>
      </View>
      {reason && squad.members.length < RANKED_AT ? <T variant="label">{reason}</T> : null}
      <T variant="small" tone="textMuted">
        {full
          ? "The squad is full, so new requests can't be approved."
          : "Athletes who use this code ask to join. The captain approves each request."}
      </T>
      <Button
        label="Share invite"
        // While the squad is too small to rank, inviting is the thing to do here.
        variant={part === "invite" ? "primary" : "secondary"}
        disabled={full}
        onPress={() => Share.share({ message: inviteMessage(squad.name, squad.inviteCode!) })}
      />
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

  if (part === "invite") return inviteCard;

  if (part === "requests") {
    if (!isCaptain || squad.requests.length === 0) return null;
    return (
      <View style={styles.section}>
        <SectionHeader
          title="Waiting to join"
          subtitle={full ? "The squad is full. Remove someone to approve a request." : "You decide who joins."}
        />
        <LaneBlock>
          {squad.requests.map((r) => (
            <View key={r.id} style={styles.request}>
              <View style={styles.requestInfo}>
                <T variant="label">{displayName(r.name)}</T>
                <T variant="small" tone="textMuted">
                  {requestPlace(r)}{SEP}{requestMemberSince(r)}
                </T>
                <T variant="small" tone="textMuted">
                  {requestSeason(r)}
                </T>
                {r.note ? <T accessibilityLabel={`Their message: ${r.note}`}>{`“${r.note}”`}</T> : null}
              </View>
              <ButtonRow>
                <Button
                  label="Decline"
                  variant="secondary"
                  disabled={busy}
                  accessibilityLabel={`Decline ${displayName(r.name)}`}
                  onPress={() => act(() => actions.decide(r.id, false))}
                />
                <Button
                  label="Approve"
                  disabled={busy || full}
                  accessibilityLabel={`Approve ${displayName(r.name)}`}
                  onPress={() => act(() => actions.decide(r.id, true))}
                />
              </ButtonRow>
            </View>
          ))}
        </LaneBlock>
      </View>
    );
  }

  return (
    <View style={styles.stack}>
      <SquadPhotoHeader squadId={squad.id} name={squad.name} city={squad.city} isCaptain={isCaptain} />
      <View style={styles.section}>
        <SectionHeader title="Athletes" subtitle={`${squad.members.length} of ${SQUAD_MAX}`} />
        <ListGroup>
          {squad.members.map((m, i) => {
            const isMe = m.userId === myUserId;
            const manageable = isCaptain && !isMe;
            return (
              <ListRow
                key={m.userId}
                title={displayName(m.name)}
                subtitle={m.city ?? undefined}
                highlighted={isMe}
                leading={
                  <T variant="metric" tone={isMe ? "accent" : "textMuted"} numeric>
                    {String(i + 1)}
                  </T>
                }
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

      {!inviteFirst(squad) && inviteCard}

      <Button label="Leave squad" variant="destructiveGhost" disabled={busy} onPress={confirmLeave} />
    </View>
  );
}

/** A block under a lane line instead of a card: the squad's invite, requests and home city. */
function LaneBlock({ children }: { children: ReactNode }) {
  const t = useTheme();
  return <View style={[styles.block, { borderTopColor: t.color.borderStrong }]}>{children}</View>;
}

const styles = StyleSheet.create({
  block: { borderTopWidth: 2, paddingTop: space.md, gap: layout.stackGap },
  stack: { gap: space.xl },
  section: { gap: layout.headingGap },
  request: { gap: space.sm },
  requestInfo: { gap: space.xxs },
  badges: { flexDirection: "row", gap: space.xs },
  code: { gap: space.xxs },
});

/**
 * Where the squad competes this season, and any change planned for next season. Members can live
 * anywhere; the squad ranks in one city per season. Only the captain can plan a change, and it takes
 * effect on January 1, so a squad can't hop to a weaker city mid-season.
 */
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
  const nextSeason = home?.next?.fromSeason ?? new Date().getFullYear() + 1;

  return (
    <LaneBlock>
      <View style={styles.code}>
        <T variant="heading" tone="textMuted">
          Home city
        </T>
        <T variant="display">{home?.city ?? squad.city}</T>
      </View>
      <T variant="small" tone="textMuted">
        Your squad ranks here this season. Its athletes can live anywhere.
      </T>
      {home?.next ? <T variant="label">{`From ${home.next.fromSeason}: ${home.next.city}`}</T> : null}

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
            {`It takes effect on January 1, ${nextSeason}. Points stay where they were earned, and you can change or cancel the plan until then.`}
          </T>
          <Button label="Cancel" variant="ghost" onPress={() => setChoosing(false)} />
        </View>
      )}
    </LaneBlock>
  );
}
