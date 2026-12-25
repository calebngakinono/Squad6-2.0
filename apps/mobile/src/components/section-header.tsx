import { Pressable, StyleSheet, useWindowDimensions, View } from "react-native";
import { T } from "@/components/screen-text";
import { useTheme } from "@/theme/theme";
import { layout, minTouch, radius, space } from "@/theme/tokens";

type Props = {
  title: string;
  /** One short line under the title. */
  subtitle?: string;
  /** A small text action on the right ("See all", "Edit"). */
  action?: { label: string; onPress: () => void; accessibilityLabel?: string };
};

// Heading for a group of content within a screen. Announced as a header to screen readers.
export function SectionHeader({ title, subtitle, action }: Props) {
  const t = useTheme();
  const { fontScale } = useWindowDimensions();
  // Large words don't fit beside each other: the action goes under both lines then.
  const under = fontScale > layout.largeText;
  const button = action ? (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={action.accessibilityLabel ?? action.label}
      onPress={action.onPress}
      style={({ pressed }) => [
        styles.action,
        under ? styles.under : styles.beside,
        pressed && { backgroundColor: t.color.surfacePressed },
      ]}
    >
      <T variant="label" tone="link">
        {action.label}
      </T>
    </Pressable>
  ) : null;
  return (
    <View style={styles.wrap}>
      <View style={styles.row}>
        <T variant="heading" accessibilityRole="header" style={styles.title}>
          {title}
        </T>
        {under ? null : button}
      </View>
      {subtitle ? (
        <T variant="small" tone="textMuted">
          {subtitle}
        </T>
      ) : null}
      {under ? button : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.xxs, paddingTop: space.sm },
  row: { flexDirection: "row", alignItems: "flex-end", gap: space.md },
  title: { flex: 1 },
  action: { minHeight: minTouch, minWidth: minTouch, justifyContent: "center", alignItems: "center", paddingHorizontal: space.sm, borderRadius: radius.pill },
  // The tap area goes past the edge, so the words line up with it, and with the title's own line.
  beside: { marginRight: -space.sm, marginBottom: -space.inset },
  under: { alignSelf: "flex-start", marginLeft: -space.sm },
});
