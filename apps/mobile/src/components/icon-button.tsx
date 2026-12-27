import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { PressScale } from "@/components/press-scale";
import { Icon, type IconName } from "@/components/icon";
import { T } from "@/components/screen-text";
import { useTheme } from "@/theme/theme";
import { minTouch, radius, size } from "@/theme/tokens";

type Props = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  /** How much is new behind it: that rides on the icon. The label says it too. */
  unread?: number;
} & ({ icon: IconName; children?: never } | { children: ReactNode; icon?: never });

export function IconButton({ label, icon, onPress, disabled, unread = 0, children }: Props) {
  const { color } = useTheme();
  return (
    <PressScale
      accessibilityLabel={label}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.button, { backgroundColor: pressed ? color.surfacePressed : "transparent" }]}
    >
      {icon ? <Icon name={icon} color={disabled ? color.disabled : color.text} size={size.icon.action} /> : children}
      {unread > 0 ? (
        <View style={[styles.count, { backgroundColor: color.accent }]}>
          <T variant="caption" tone="onAccent" numeric maxFontSizeMultiplier={1.1} style={styles.number}>
            {unread > 99 ? "99+" : String(unread)}
          </T>
        </View>
      ) : null}
    </PressScale>
  );
}

const styles = StyleSheet.create({
  button: { minHeight: minTouch, minWidth: minTouch, alignItems: "center", justifyContent: "center", borderRadius: radius.pill },
  count: { position: "absolute", top: 4, right: 0, minWidth: 18, height: 18, borderRadius: radius.pill, paddingHorizontal: 4, alignItems: "center", justifyContent: "center" },
  number: { fontSize: 12, lineHeight: 16 },
});
