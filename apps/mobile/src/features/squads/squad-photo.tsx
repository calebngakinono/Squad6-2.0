import { useState } from "react";
import { Alert, StyleSheet, View } from "react-native";
import { PressScale } from "@/components/press-scale";
import { T } from "@/components/screen-text";
import { SquadShield } from "@/components/squad-shield";
import { TextLink } from "@/components/text-link";
import { causeMessage } from "@/lib/errors";
import { choosePhoto, photoErrorMessage, removeSquadPhoto, setSquadPhoto } from "@/features/photos/api";
import { rememberSquadPhoto, usePhotoUrl, useSquadPhotoPaths } from "@/features/photos/avatars";
import { size, space } from "@/theme/tokens";
import type { MySquad } from "./api";

/** A squad's shield with its photo, or with its emblem until it has one. */
export function SquadAvatar({ squadId, size }: { squadId: string; size: number }) {
  const path = useSquadPhotoPaths([squadId])[squadId] ?? null;
  return <SquadShield squadId={squadId} photo={usePhotoUrl("squad-avatars", path)} size={size} />;
}

/**
 * Who the squad is, at the top of its settings: shield, name, city and what it says about itself. The captain can give it a
 * photo in place of the emblem. Every athlete signed in to Squad Six sees a squad's picture (standings, Social).
 */
export function SquadIdentity({ squad: { id, name, city, description }, captain }: { squad: Pick<MySquad, "id" | "name" | "city" | "description">; captain: boolean }) {
  const path = useSquadPhotoPaths([id])[id] ?? null;
  const [busy, setBusy] = useState(false);

  async function change() {
    if (busy) return;
    const picked = await choosePhoto({ title: "Squad photo", square: true, canRemove: !!path });
    if (!picked) return;
    setBusy(true);
    try {
      if (picked === "remove") {
        await removeSquadPhoto();
        rememberSquadPhoto(id, null);
      } else {
        rememberSquadPhoto(id, await setSquadPhoto(id, picked));
      }
    } catch (e) {
      Alert.alert("Couldn’t update the squad photo", photoErrorMessage(e) ?? causeMessage(e));
    } finally {
      setBusy(false);
    }
  }

  const shield = <SquadAvatar squadId={id} size={size.avatar.portrait} />;
  return (
    <View style={styles.identity}>
      <View style={styles.top}>
        {/* The words beside it do the same, and say so: a screen reader finds the one. */}
        {captain ? (
          <PressScale onPress={() => void change()} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            {shield}
          </PressScale>
        ) : (
          shield
        )}
        <View style={styles.text}>
          <T variant="title" accessibilityRole="header">
            {name}
          </T>
          <T tone="textSecondary">{city}</T>
          {captain ? <TextLink label={busy ? "Saving the photo…" : path ? "Change photo" : "Add a photo"} disabled={busy} onPress={() => void change()} /> : null}
        </View>
      </View>
      {description ? <T tone="textSecondary">{description}</T> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  identity: { gap: space.sm },
  top: { flexDirection: "row", alignItems: "center", gap: space.md },
  text: { flex: 1 },
});
