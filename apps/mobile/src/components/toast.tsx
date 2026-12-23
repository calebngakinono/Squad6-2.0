import { Pressable, StyleSheet } from "react-native";
import { T } from "@/components/screen-text";
import { elevationStyle, useTheme } from "@/theme/theme";
import { minTouch, radius, space } from "@/theme/tokens";

export function Toast({ title, body, onPress }: { title: string; body: string; onPress: () => void }) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${body}`}
      accessibilityHint="Open notification"
      accessibilityLiveRegion="polite"
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        { backgroundColor: pressed ? t.color.surfacePressed : t.color.surfaceRaised },
        elevationStyle(t.elevation.raised, t.color),
      ]}
    >
      <T variant="label" numberOfLines={1}>{title}</T>
      <T variant="small" tone="textMuted" numberOfLines={2}>{body}</T>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { minHeight: minTouch, borderRadius: radius.tile, borderCurve: "continuous", paddingHorizontal: space.md, paddingVertical: space.inset, gap: space.xxs },
});
