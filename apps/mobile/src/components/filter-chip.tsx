import { StyleSheet } from "react-native";
import { Icon } from "@/components/icon";
import { PressScale } from "@/components/press-scale";
import { T } from "@/components/screen-text";
import { chooseAction } from "@/lib/action-sheet";
import { haptic } from "@/lib/haptics";
import { useTheme } from "@/theme/theme";
import { minTouch, radius, space } from "@/theme/tokens";

type Props<V> = {
  /** What is being chosen, for the sheet's title and screen readers ("Where", "Season"). */
  label: string;
  value: V;
  options: readonly { value: V; label: string }[];
  onChange: (value: V) => void;
};

// A compact filter: a small pill showing the current choice with a chevron; tapping opens the system
// sheet to pick another. For secondary choices (place, season) that don't need a whole row of tabs.
export function FilterChip<V>({ label, value, options, onChange }: Props<V>) {
  const t = useTheme();
  const current = options.find((o) => o.value === value)?.label ?? "";
  return (
    <PressScale
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${current}`}
      accessibilityHint="Opens a list to choose another"
      onPress={async () => {
        haptic.select();
        const next = await chooseAction(label, options.map((o) => ({ label: o.label, value: o.value })));
        if (next !== null && next !== value) onChange(next);
      }}
      style={({ pressed }) => [styles.chip, { backgroundColor: pressed ? t.color.surfacePressed : t.color.surface, borderColor: t.color.border }]}
    >
      <T variant="label" numberOfLines={1}>
        {current}
      </T>
      <Icon name="chevron.down" size={12} color={t.color.textMuted} />
    </PressScale>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.xs + 2,
    minHeight: minTouch - 8,
    paddingHorizontal: space.md - 2,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    alignSelf: "flex-start",
  },
});
