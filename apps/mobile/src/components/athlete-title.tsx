import { StyleSheet, View } from "react-native";
import { CertifiedMark } from "@/components/certified-mark";
import { Icon } from "@/components/icon";
import { T } from "@/components/screen-text";
import { useFeaturedBadges } from "@/features/achievements/api";
import { useCertified } from "@/features/photos/avatars";
import { useTheme } from "@/theme/theme";
import { space } from "@/theme/tokens";

/**
 * The title under every athlete's name on a profile: everyone who joins Squad Six is an athlete
 * (Caleb, 2026-12-09). An account Squad Six certified reads "Certified athlete" with the check. The badge the
 * athlete chose to show follows, by name.
 */
export function AthleteTitle({ userId }: { userId: string }) {
  const t = useTheme();
  const certified = useCertified([userId])[userId] ?? false;
  const badge = useFeaturedBadges([userId])[userId] ?? null;
  const title = certified ? "Certified athlete" : "Athlete";
  return (
    <View style={styles.row} accessible accessibilityLabel={badge ? `${title}, badge: ${badge.name}` : title}>
      <T variant="caption" tone="textMuted">
        {title}
      </T>
      {certified ? <CertifiedMark size={13} /> : null}
      {badge ? (
        <>
          <Icon name="medal.fill" size={13} color={t.color.textMuted} />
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
