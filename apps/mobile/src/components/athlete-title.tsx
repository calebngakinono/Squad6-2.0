import { StyleSheet, View } from "react-native";
import { CertifiedMark } from "@/components/certified-mark";
import { T } from "@/components/screen-text";
import { useCertified } from "@/features/photos/avatars";
import { space } from "@/theme/tokens";

/**
 * The title under every athlete's name on a profile: everyone who joins Squad Six is an athlete
 * (Caleb, 2026-12-09). An account Squad Six certified reads "Certified athlete" with the check.
 */
export function AthleteTitle({ userId }: { userId: string }) {
  const certified = useCertified([userId])[userId] ?? false;
  return (
    <View style={styles.row} accessible accessibilityLabel={certified ? "Certified athlete" : "Athlete"}>
      <T variant="caption" tone="textMuted">
        {certified ? "Certified athlete" : "Athlete"}
      </T>
      {certified ? <CertifiedMark size={13} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: space.xs },
});
