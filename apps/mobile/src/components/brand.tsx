import type { ReactNode } from "react";
import { Image, StyleSheet, View } from "react-native";
import { T } from "@/components/screen-text";
import { radius, size, space } from "@/theme/tokens";

/** The mark and the name, as they open Home and the welcome. Children sit at the end of the line. */
export function Brand({ children }: { children?: ReactNode }) {
  return (
    <View style={styles.row}>
      <Image accessible={false} accessibilityIgnoresInvertColors source={require("@/assets/images/icon.png")} style={styles.mark} />
      <T variant="brand" style={styles.name}>
        Squad Six
      </T>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: space.sm },
  mark: { width: size.avatar.small, height: size.avatar.small, borderRadius: radius.pill },
  name: { flex: 1 },
});
