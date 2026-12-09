import { Pressable, StyleSheet, useWindowDimensions, View } from "react-native";
import { T } from "@/components/screen-text";
import { useTheme } from "@/theme/theme";
import { minTouch, space } from "@/theme/tokens";

export type LaneStat = { label: string; value: string; spoken?: string; onPress?: () => void };

// Posts, followers, following and season points as figures between two lane lines. Four cells become a
// 2x2 block at the largest text sizes instead of shrinking the numbers.
export function LaneStats({ items }: { items: LaneStat[] }) {
  const t = useTheme();
  const { fontScale } = useWindowDimensions();
  const grid = items.length > 3 && fontScale >= 1.35;
  return (
    <View style={[styles.stats, grid && styles.wrap, { borderColor: t.color.borderStrong }]}>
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
          <T variant="display" numeric align="center" numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.3}>
            {s.value}
          </T>
          <T variant="heading" tone="textMuted" align="center" numberOfLines={2} maxFontSizeMultiplier={1.4}>
            {s.label}
          </T>
        </Pressable>
      ))}
    </View>
  );
}


const styles = StyleSheet.create({
  stats: { flexDirection: "row", borderTopWidth: 2, borderBottomWidth: 2 },
  wrap: { flexWrap: "wrap" },
  cell: { flex: 1, flexBasis: 0, minWidth: 0, minHeight: minTouch + 24, alignItems: "center", justifyContent: "center", paddingVertical: space.sm, paddingHorizontal: space.xs },
  half: { flexBasis: "50%", flexGrow: 0 },
});
