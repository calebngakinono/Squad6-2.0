import { Pressable, StyleSheet, View } from "react-native";
import { T } from "@/components/screen-text";
import { useTheme } from "@/theme/theme";
import { minTouch, radius, space } from "@/theme/tokens";

export type StatItem = { label: string; value: string; onPress?: () => void };

/** Two to four numbers side by side on a profile (posts, followers, following, points). */
export function StatRow({ items }: { items: StatItem[] }) {
  const t = useTheme();
  return (
    <View style={[styles.row, { backgroundColor: t.color.surface }]}>
      {items.map((s, i) => (
        <Pressable
          key={s.label}
          accessibilityRole={s.onPress ? "button" : "text"}
          accessibilityLabel={`${s.value} ${s.label}`}
          disabled={!s.onPress}
          onPress={s.onPress}
          style={({ pressed }) => [
            styles.cell,
            i > 0 && { borderLeftColor: t.color.border, borderLeftWidth: StyleSheet.hairlineWidth },
            pressed && { backgroundColor: t.color.surfacePressed },
          ]}
        >
          <T variant="headline" numeric align="center">
            {s.value}
          </T>
          <T variant="caption" tone="textMuted" align="center">
            {s.label}
          </T>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", borderRadius: radius.tile, borderCurve: "continuous", overflow: "hidden" },
  cell: { flex: 1, minHeight: minTouch + 16, alignItems: "center", justifyContent: "center", paddingVertical: space.sm, gap: 2 },
});
