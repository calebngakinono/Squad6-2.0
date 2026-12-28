import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { Icon } from "@/components/icon";
import { PressScale } from "@/components/press-scale";
import { T } from "@/components/screen-text";
import { useTheme } from "@/theme/theme";
import { minTouch, size, space, state } from "@/theme/tokens";

type LinkProps = { title: string; value?: string; leading?: ReactNode; emphasis?: boolean; onPress: () => void; hint?: string };

// The heading of a section that opens more of it, with what matters most of it at its end.
export function SectionLink({ title, value, leading, emphasis, onPress, hint }: LinkProps) {
  const { color } = useTheme();
  return (
    <PressScale accessibilityRole="button" accessibilityLabel={[title, value].filter(Boolean).join(", ")}
      accessibilityHint={hint} onPress={onPress} style={({ pressed }) => [styles.header, pressed && { opacity: state.pressedOpacity }]}>
      {leading}
      <View style={styles.heading}>
        <T variant="heading" style={styles.headline}>{title}</T>
        {value ? <T variant={emphasis ? "button" : "label"} tone={emphasis ? "accent" : "textMuted"} numeric>{value}</T> : null}
      </View>
      <Icon name="chevron.right" size={size.icon.detail} color={color.textMuted} />
    </PressScale>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", gap: space.sm, alignItems: "center", minHeight: minTouch, paddingVertical: space.sm },
  heading: { flex: 1, flexDirection: "row", alignItems: "center", flexWrap: "wrap", columnGap: space.sm, rowGap: space.xs },
  headline: { flexGrow: 1, maxWidth: "100%" },
});
