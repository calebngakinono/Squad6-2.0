import { StyleSheet, View } from "react-native";
import { CertifiedMark } from "@/components/certified-mark";
import { badgeLabel } from "@/components/name-marks";
import { Print } from "@/components/print";
import { T } from "@/components/screen-text";
import { useFeaturedBadges } from "@/features/achievements/api";
import { useCertified } from "@/features/photos/avatars";
import { artworkFor } from "@/theme/prints";
import { space } from "@/theme/tokens";

/**
 * The title under every athlete's name on a profile: everyone who joins Squad Six is an athlete
 * (Caleb, 2026-12-09). An account Squad Six certified reads "Certified athlete" with the check. The badge the
 * athlete chose to show follows, by name.
 */
export function AthleteTitle({ userId }: { userId: string }) {
  const certified = useCertified([userId])[userId] ?? false;
  const badge = useFeaturedBadges([userId])[userId] ?? null;
  const artwork = badge && artworkFor(badge.artwork, badge.period);
  const title = certified ? "Certified athlete" : "Athlete";
  return (
    <View style={styles.row} accessible accessibilityLabel={badge ? `${title}, ${badgeLabel(badge)}` : title}>
      <T variant="caption" tone="textMuted">
        {title}
      </T>
      {certified ? <CertifiedMark size={13} /> : null}
      {badge ? (
        <>
          {artwork ? <Print artwork={artwork} width={14} /> : null}
          <T variant="caption" tone="textMuted" numberOfLines={1} style={styles.shrink}>
            {badge.name}
          </T>
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: space.xs },
  shrink: { flexShrink: 1 },
});
