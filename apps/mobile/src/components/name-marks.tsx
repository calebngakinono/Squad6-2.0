import { StyleSheet, View } from "react-native";
import { CertifiedMark } from "@/components/certified-mark";
import { Print } from "@/components/print";
import { useFeaturedBadges } from "@/features/achievements/api";
import { useCertified } from "@/features/photos/avatars";
import { artworkFor } from "@/theme/prints";
import { space } from "@/theme/tokens";

/**
 * The marks after an athlete's name, everywhere a name is shown: the certified check (only Squad Six grants
 * it) and the one achievement the athlete chose to show. Nothing for someone who hides their achievements.
 * The badge is its own print, as small as a stamp.
 */
export function NameMarks({ userId, size = 15 }: { userId: string | null | undefined; size?: number }) {
  const certified = useCertified([userId])[userId ?? ""] ?? false;
  const badge = useFeaturedBadges([userId])[userId ?? ""] ?? null;
  const artwork = badge && artworkFor(badge.artwork);
  if (!certified && !artwork) return null;
  return (
    <View style={styles.row}>
      {certified ? <CertifiedMark size={size} /> : null}
      {artwork ? (
        <View accessible accessibilityRole="image" accessibilityLabel={`Badge: ${badge.name}`}>
          <Print artwork={artwork} width={size} />
        </View>
      ) : null}
    </View>
  );
}

/**
 * What the marks say after each name ("certified, badge: 10 workouts", or "" for none), for rows that are read
 * out as one (a list row, a post header). One lookup for the whole list.
 */
export function useNameMarkLabels(ids: readonly (string | null | undefined)[]): Record<string, string> {
  const certified = useCertified(ids);
  const badges = useFeaturedBadges(ids);
  const out: Record<string, string> = {};
  for (const id of ids) if (id) out[id] = [certified[id] && "certified", badges[id] && `badge: ${badges[id]!.name}`].filter(Boolean).join(", ");
  return out;
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: space.xs },
});
