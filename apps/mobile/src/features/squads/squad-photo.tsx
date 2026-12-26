import { useState } from "react";
import { ActivityIndicator, Alert, Pressable, StyleSheet, View } from "react-native";
import { Icon } from "@/components/icon";
import { PressScale } from "@/components/press-scale";
import { T } from "@/components/screen-text";
import { SquadShield } from "@/components/squad-shield";
import { causeMessage } from "@/lib/errors";
import { choosePhoto, photoErrorMessage, removeSquadPhoto, reportSquadPhoto, setSquadPhoto } from "@/features/photos/api";
import { rememberSquadPhoto, usePhotoUrl, useSquadPhotoPaths } from "@/features/photos/avatars";
import { offerPhotoReport } from "@/features/photos/report";
import { useTheme } from "@/theme/theme";
import { radius, space } from "@/theme/tokens";

/** A squad's shield with its photo, or with its emblem until it has one. Someone else's photo can be reported. */
export function SquadAvatar({ squadId, name, size, reportable = false }: { squadId: string; name: string | null; size: number; reportable?: boolean }) {
  const path = useSquadPhotoPaths([squadId])[squadId] ?? null;
  const url = usePhotoUrl("squad-avatars", path);
  const shield = <SquadShield squadId={squadId} photo={url} size={size} />;
  if (!reportable || !path || !url) return shield;
  const what = `${name ?? "Their"} squad photo`;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={what}
      accessibilityHint="Options for this photo, including report"
      onPress={() => offerPhotoReport(what, () => reportSquadPhoto(path))}
    >
      {shield}
    </Pressable>
  );
}

/**
 * The squad's picture at the top of Athletes, in one row with its city and size (the name is the screen
 * title): the captain taps the picture to take, choose or remove one; everyone else just sees it. Every
 * athlete signed in to Squad Six can see a squad's picture (standings, Social).
 */
export function SquadPhotoHeader({ squadId, name, city, count, isCaptain }: { squadId: string; name: string; city: string; count: string; isCaptain: boolean }) {
  const t = useTheme();
  const path = useSquadPhotoPaths([squadId])[squadId] ?? null;
  const [busy, setBusy] = useState(false);

  async function change() {
    if (busy) return;
    const picked = await choosePhoto({ title: "Squad photo", square: true, canRemove: !!path });
    if (!picked) return;
    setBusy(true);
    try {
      if (picked === "remove") {
        await removeSquadPhoto();
        rememberSquadPhoto(squadId, null);
      } else {
        rememberSquadPhoto(squadId, await setSquadPhoto(squadId, picked));
      }
    } catch (e) {
      Alert.alert("Couldn't update the squad photo", photoErrorMessage(e) ?? causeMessage(e));
    } finally {
      setBusy(false);
    }
  }

  const picture = <SquadAvatar squadId={squadId} name={name} size={76} />;
  return (
    <View style={styles.wrap}>
      {isCaptain ? (
        <PressScale
          accessibilityRole="button"
          accessibilityLabel={path ? "Squad photo" : "Add a squad photo"}
          accessibilityHint="Take, choose or remove a photo. Every athlete signed in to Squad Six can see it."
          accessibilityState={{ busy }}
          onPress={() => void change()}
        >
          {picture}
          <View style={[styles.badge, { backgroundColor: t.color.surfaceRaised, borderColor: t.color.background }]}>
            {busy ? <ActivityIndicator size="small" color={t.color.accentText} /> : <Icon name="camera.fill" size={14} color={t.color.accentText} />}
          </View>
        </PressScale>
      ) : (
        picture
      )}
      <View style={styles.text}>
        <T variant="headline" numberOfLines={2}>
          {city}
        </T>
        <T variant="small" tone="textMuted">
          {count}
        </T>
        {isCaptain && !path ? (
          <T variant="small" tone="textMuted">
            Tap the shield to add a squad photo
          </T>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: "row", alignItems: "center", gap: space.md },
  text: { flex: 1, gap: space.xxs },
  badge: {
    position: "absolute",
    right: -4,
    bottom: -4,
    width: 26,
    height: 26,
    borderRadius: radius.pill,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
});
