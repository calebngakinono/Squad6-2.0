import { spoken } from "@squad-six/shared";
import { router } from "expo-router";
import { StyleSheet, View } from "react-native";
import { Avatar } from "@/components/avatar";
import { Button } from "@/components/button";
import { ButtonRow } from "@/components/button-row";
import { PressScale } from "@/components/press-scale";
import { T } from "@/components/screen-text";
import { SectionHeader } from "@/components/section-header";
import { useAvatarPaths } from "@/features/photos/avatars";
import { size, space, state } from "@/theme/tokens";
import { squadApi, type JoinRequest, type MySquad } from "./api";
import { requestMemberSince, requestPlace, requestSeason } from "./request-view";
import type { Act } from "./use-squad";

/** Who is waiting to join, for the captain to decide. */
export function JoinRequests({ squad, full, busy, act }: { squad: MySquad; full: boolean; busy: boolean; act: Act }) {
  const { requests } = squad;
  const photos = useAvatarPaths(requests.map((r) => r.userId));
  if (requests.length === 0) return null;
  return (
    <View style={styles.list}>
      <SectionHeader
        title={requests.length === 1 ? "Wants to join" : `${requests.length} want to join`}
        subtitle={full ? "Your squad is full, so there’s no place yet." : undefined}
      />
      {requests.map((r) => (
        <Request key={r.id} request={r} photo={photos[r.userId]} full={full} busy={busy} act={act} />
      ))}
    </View>
  );
}

type RequestProps = { request: JoinRequest; photo: string | null | undefined; full: boolean; busy: boolean; act: Act };

function Request({ request: r, photo, full, busy, act }: RequestProps) {
  const name = r.name?.trim() || "An athlete";
  const facts = [requestPlace(r), requestSeason(r), requestMemberSince(r)];
  return (
    <View style={styles.request}>
      <PressScale
        accessibilityRole="button"
        accessibilityLabel={spoken([name, ...facts].join(". "))}
        accessibilityHint="Opens their profile"
        onPress={() => router.push({ pathname: "/athlete/[id]", params: { id: r.userId } })}
        style={({ pressed }) => [styles.person, pressed && { opacity: state.pressedOpacity }]}
      >
        <Avatar name={r.name} path={photo} size={size.avatar.member} />
        <View style={styles.facts}>
          <T variant="headline">{name}</T>
          {facts.map((fact) => (
            <T key={fact} variant="small" tone="textMuted">
              {fact}
            </T>
          ))}
        </View>
      </PressScale>
      {r.note ? <T accessibilityLabel={`Their message: ${r.note}`}>{`“${r.note}”`}</T> : null}
      <ButtonRow>
        <Button label="Decline" variant="secondary" disabled={busy} accessibilityLabel={`Decline ${name}`} onPress={() => void act(() => squadApi.decide(r.id, false))} />
        {/* Nobody can be approved into a full squad: no greyed-out button, the heading says why. */}
        {full ? null : <Button label="Approve" disabled={busy} accessibilityLabel={`Approve ${name}`} onPress={() => void act(() => squadApi.decide(r.id, true))} />}
      </ButtonRow>
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: space.md },
  request: { gap: space.inset },
  person: { flexDirection: "row", gap: space.md },
  facts: { flex: 1, gap: space.xxs },
});
