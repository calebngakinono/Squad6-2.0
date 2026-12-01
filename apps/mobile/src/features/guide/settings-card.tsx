import { Pressable, StyleSheet, View } from "react-native";
import { Card } from "@/components/card";
import { Icon } from "@/components/icon";
import { T } from "@/components/screen-text";
import { haptic } from "@/lib/haptics";
import { useTheme } from "@/theme/theme";
import { minTouch, radius, space } from "@/theme/tokens";
import { formatParam, stepParam } from "./format";
import type { Param } from "./templates";

// A suggested session's settings (repeats, how long, how far), each with − and + buttons. Changing one
// rebuilds the steps below.
export function SettingsCard({ params, values, miles, onChange }: { params: readonly Param[]; values: Record<string, number>; miles: boolean; onChange: (key: string, value: number) => void }) {
  const t = useTheme();
  return (
    <Card>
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
              hitSlop={4}
              onPress={() => {
                haptic.select();
                onChange(p.key, next);
              }}
              style={({ pressed }) => [styles.step, { backgroundColor: pressed ? t.color.surfacePressed : t.color.surfaceSunken, opacity: disabled ? 0.4 : 1 }]}
            >
              <Icon name={dir > 0 ? "plus" : "minus"} size={16} color={t.color.text} />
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
            <T variant="label" numeric align="center" style={styles.value} accessibilityLiveRegion="polite">
              {formatParam(p, v, miles)}
            </T>
            {button(1)}
          </View>
        );
      })}
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: space.sm, minHeight: minTouch + 4 },
  label: { flex: 1 },
  value: { minWidth: 72 },
  step: { width: 40, height: 40, borderRadius: radius.pill, alignItems: "center", justifyContent: "center" },
});
