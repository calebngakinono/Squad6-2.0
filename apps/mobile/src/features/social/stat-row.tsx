import { Pressable, StyleSheet, useWindowDimensions, View } from "react-native";
import { T } from "@/components/screen-text";
import { useTheme } from "@/theme/theme";
import { minTouch, radius, space } from "@/theme/tokens";

/** `value` is what shows (shortened, "12.5K"); `spoken` the exact number for VoiceOver. */
export type StatItem = { label: string; value: string; spoken?: string; onPress?: () => void };

/**
 * Two to four numbers on a profile (posts, followers, following, points), each in an equal-width cell
 * with the number and label centered. At the largest text sizes four cells become a 2×2 grid rather than
 * shrinking the numbers.
 */
export function StatRow({ items }: { items: StatItem[] }) {
  const t = useTheme();
  const { fontScale } = useWindowDimensions();
  const grid = items.length > 3 && fontScale >= 1.35;
  return (
    <View style={[styles.row, grid && styles.wrap, { backgroundColor: t.color.surface }]}>
      {items.map((s, i) => (
        <Pressable
          key={s.label}
          accessibilityRole={s.onPress ? "button" : "text"}
          accessibilityLabel={`${s.spoken ?? s.value} ${s.label}`}
          disabled={!s.onPress}
          onPress={s.onPress}
          style={({ pressed }) => [
            styles.cell,
            grid && styles.half,
            (grid ? i % 2 === 1 : i > 0) && { borderLeftColor: t.color.border, borderLeftWidth: StyleSheet.hairlineWidth },
            grid && i >= 2 && { borderTopColor: t.color.border, borderTopWidth: StyleSheet.hairlineWidth },
            pressed && { backgroundColor: t.color.surfacePressed },
          ]}
        >
          <T variant="headline" numeric align="center" numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.6}>
            {s.value}
          </T>
          <T variant="caption" tone="textMuted" align="center" numberOfLines={2} maxFontSizeMultiplier={1.6}>
            {s.label}
          </T>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", borderRadius: radius.tile, borderCurve: "continuous", overflow: "hidden" },
  wrap: { flexWrap: "wrap" },
  // Equal widths whatever the numbers: flexBasis 0 means a long number can never widen its cell.
  cell: { flex: 1, flexBasis: 0, minWidth: 0, minHeight: minTouch + 16, alignItems: "center", justifyContent: "center", paddingVertical: space.sm, paddingHorizontal: space.xs, gap: 2 },
  half: { flexBasis: "50%", flexGrow: 0 },
});
