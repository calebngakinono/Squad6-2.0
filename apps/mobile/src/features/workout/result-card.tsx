import type { SocialWorkoutCard } from "@squad-six/shared";
import type { ComponentRef, RefObject } from "react";
import { Alert, StyleSheet, View } from "react-native";
import { Icon } from "@/components/icon";
import { T } from "@/components/screen-text";
import { activityLabel, dayLabel } from "@/features/history/view";
import { useUnitSystem } from "@/features/settings/units";
import { haptic } from "@/lib/haptics";
import { useTheme } from "@/theme/theme";
import { radius, space } from "@/theme/tokens";
import { ACTIVITY_SYMBOL } from "./activity-symbol";
import type { Activity } from "./machine";
import { formatDistance } from "./tracking/track";
import { cardDuration } from "./result-format";

export type CardHandle = ComponentRef<typeof View>;

/**
 * A finished workout as a result card worth sharing (2026-12-10): mint on paper, deep teal on dark, the
 * activity's figure in a teal disc, the time as the big number, distance beside it when there is a
 * validated one, points as a solid teal pill, a large faded figure behind and a small Squad Six mark.
 * Every number comes from the server; a workout that didn't count says why instead of a pill. Used on
 * Social posts and at the top of a finished workout.
 */
export function ResultCard({ card, cardRef, note: noteOverride }: { card: SocialWorkoutCard; cardRef?: RefObject<CardHandle | null>; note?: string }) {
  const t = useTheme();
  const miles = useUnitSystem() === "us";
  const counted = card.outcome === "counted";
  const symbol = ACTIVITY_SYMBOL[card.activity as Activity] ?? ACTIVITY_SYMBOL.other;
  const name = activityLabel(card.activity);
  const time = cardDuration(card.active_minutes);
  const distance = card.distance_m ? formatDistance(card.distance_m, miles) : null;
  const day = dayLabel(card.local_date, new Date());
  const note = counted ? null : (noteOverride ?? (card.outcome === "unverified" ? "Timer only, no points" : "Points pending"));
  return (
    <View
      ref={cardRef}
      collapsable={false}
      style={[styles.result, { backgroundColor: t.color.accentSoft }]}
      accessible
      accessibilityLabel={`${name}, ${day}. Time ${time}${distance ? `, distance ${distance}` : ""}. ${counted ? `${card.points} points` : note}`}
    >
      <View pointerEvents="none" style={styles.watermark}>
        <Icon name={symbol} size={150} color={t.color.accentText} />
      </View>
      <View style={styles.head}>
        <View style={[styles.disc, { backgroundColor: t.color.accent }]}>
          <Icon name={symbol} size={22} color={t.color.onAccent} />
        </View>
        <View style={styles.title}>
          <T variant="heading" numberOfLines={1}>
            {name}
          </T>
          <T variant="caption" tone="textMuted" numberOfLines={1}>
            {day}
          </T>
        </View>
      </View>
      <View style={styles.figures}>
        <Figure value={time} label="Time" />
        {distance ? <Figure value={distance} label="Distance" /> : null}
      </View>
      <View style={styles.foot}>
        {counted ? (
          <View style={[styles.pointsPill, { backgroundColor: t.color.accent }]}>
            <T variant="label" numeric style={{ color: t.color.onAccent }}>{`+${card.points} pts`}</T>
          </View>
        ) : (
          <T variant="caption" tone="textMuted" style={styles.note}>
            {note}
          </T>
        )}
        <T variant="caption" tone="accent" style={styles.brand}>
          SQUAD SIX
        </T>
      </View>
    </View>
  );
}

function Figure({ value, label }: { value: string; label: string }) {
  return (
    <View style={styles.figure}>
      <T variant="display" numeric numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.2}>
        {value}
      </T>
      <T variant="caption" tone="textMuted">
        {label}
      </T>
    </View>
  );
}

/**
 * My workout's result card as a picture, out through the system share sheet (Instagram Stories,
 * Messages, Photos…). Only for my own workouts. The modules load on tap so an older development build
 * without them still opens; it just says sharing isn't there.
 */
export async function shareCardImage(ref: RefObject<CardHandle | null>) {
  if (!ref.current) return;
  haptic.tap();
  try {
    const [{ captureRef }, Sharing] = await Promise.all([import("react-native-view-shot"), import("expo-sharing")]);
    if (!(await Sharing.isAvailableAsync())) {
      Alert.alert("Sharing isn't available", "This phone can't open the share sheet right now.");
      return;
    }
    const uri = await captureRef(ref, { format: "png", quality: 1, result: "tmpfile" });
    await Sharing.shareAsync(uri, { mimeType: "image/png", UTI: "public.png" });
  } catch {
    Alert.alert("Couldn't share", "Update the app and try again.");
  }
}

const styles = StyleSheet.create({
  result: { borderRadius: radius.card, padding: space.md, gap: space.md, overflow: "hidden" },
  watermark: { position: "absolute", right: -space.lg, bottom: -space.lg, opacity: 0.12 },
  head: { flexDirection: "row", alignItems: "center", gap: space.sm },
  disc: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
  title: { flex: 1, gap: 2 },
  figures: { flexDirection: "row", gap: space.xl },
  figure: { flexShrink: 1 },
  foot: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: space.sm },
  note: { flexShrink: 1 },
  pointsPill: { borderRadius: radius.pill, paddingHorizontal: space.md, paddingVertical: space.xs },
  brand: { letterSpacing: 1.5 },
});
