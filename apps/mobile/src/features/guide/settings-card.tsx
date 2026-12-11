import { Pressable, StyleSheet, View } from "react-native";
import { Icon } from "@/components/icon";
import { T } from "@/components/screen-text";
import { haptic } from "@/lib/haptics";
import { useTheme } from "@/theme/theme";
import { minTouch, radius, space } from "@/theme/tokens";
import { formatParam, stepParam } from "./format";
import type { Param } from "./templates";

// A suggested session's settings (repeats, how long, how far), on one rounded card (2026-12-10), each a row: its name, then − and +
// buttons around the current value set as a figure. Changing one rebuilds the steps below.
export function SettingsCard({ params, values, miles, onChange }: { params: readonly Param[]; values: Record<string, number>; miles: boolean; onChange: (key: string, value: number) => void }) {
  const t = useTheme();
  return (
    <View style={[styles.card, { backgroundColor: t.color.surface }]}>
      {params.map((p, k) => {
        const v = values[p.key];
        const button = (dir: 1 | -1) => {
          const next = stepParam(p, v, dir, miles);
          const disabled = next === v;
          return (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${dir > 0 ? "More" : "Less"} ${p.label.toLowerCase()}`}
              accessibilityState={{ disabled }}
              disabled={disabled}
                            onPress={() => {
                haptic.select();
                onChange(p.key, next);
              }}
              style={({ pressed }) => [styles.step, { backgroundColor: t.color.accentSoft, opacity: disabled ? 0.4 : pressed ? 0.7 : 1 }]}
            >
              <Icon name={dir > 0 ? "plus" : "minus"} size={18} color={t.color.accentText} />
            </Pressable>
          );
        };
        return (
          <View
            key={p.key}
            style={[styles.row, k < params.length - 1 && { borderBottomColor: t.color.border, borderBottomWidth: StyleSheet.hairlineWidth }]}
            accessible={false}
          >
            <T style={styles.label}>{p.label}</T>
            {button(-1)}
            <T variant="metric" numeric align="center" style={styles.value} accessibilityLiveRegion="polite">
              {formatParam(p, v, miles)}
            </T>
            {button(1)}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.card, borderCurve: "continuous", paddingHorizontal: space.md },
  row: { flexDirection: "row", alignItems: "center", gap: space.sm, minHeight: 64, paddingVertical: space.xs },
  label: { flex: 1 },
  value: { minWidth: 80, flexShrink: 1 },
  step: { width: minTouch, height: minTouch, borderRadius: radius.pill, alignItems: "center", justifyContent: "center" },
});
