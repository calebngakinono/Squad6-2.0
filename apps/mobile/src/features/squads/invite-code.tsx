import { router } from "expo-router";
import { Alert } from "react-native";
import { Button } from "@/components/button";
import { T } from "@/components/screen-text";
import { SectionHeader } from "@/components/section-header";
import { squadApi, type MySquad } from "./api";
import { inTwo, inviteReason, RANKED_AT, spelledOut, SQUAD_MAX, whoDecides } from "./invite";
import type { Act } from "./use-squad";

/** The way in: a code to pass on, which only ever lets somebody ask. */
export function InviteCode({ squad, busy, act }: { squad: MySquad; busy: boolean; act: Act }) {
  const { name, inviteCode: code, members } = squad;
  if (!code) return null;
  const captain = squad.myRole === "captain";
  const full = members.length >= SQUAD_MAX;
  const reason = members.length < RANKED_AT ? inviteReason(name, members.length) : null;
  const renew = () =>
    Alert.alert("Replace the invite code?", "The old code stops working right away.", [
      { text: "Cancel", style: "cancel" },
      { text: "Replace", onPress: () => void act(squadApi.newInviteCode) },
    ]);
  return (
    <>
      <SectionHeader
        title="Invite code"
        subtitle={full ? "Your squad is full, so nobody can ask to join for now." : whoDecides(captain)}
        action={captain ? { label: "New code", accessibilityLabel: "Get a new invite code", onPress: () => (busy ? undefined : renew()) } : undefined}
      />
      {/* Nobody can use it while the squad is full: then it is only there to look up. */}
      <T variant={full ? "metric" : "display"} tone={full ? "textMuted" : "text"} numeric selectable accessibilityLabel={`Invite code ${spelledOut(code)}`}>
        {inTwo(code)}
      </T>
      {reason ? <T tone="textSecondary">{reason}</T> : null}
      {full ? null : <Button label="Invite athletes" variant="secondary" onPress={() => router.push("/invite")} />}
    </>
  );
}
