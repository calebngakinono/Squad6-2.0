import { StyleSheet } from "react-native";
import { Icon } from "@/components/icon";
import { Pick, type PickProps } from "@/components/pick";
import { T } from "@/components/screen-text";
import { useTheme } from "@/theme/theme";
import { minTouch, radius, space } from "@/theme/tokens";

// A compact filter: a small pill showing the current choice with a chevron. For secondary choices (a season, a gym) that don't
// need a whole row of tabs.
export function FilterChip<V>(props: PickProps<V>) {
  const t = useTheme();
  return (
    <Pick {...props} style={({ pressed }) => [styles.chip, { backgroundColor: pressed ? t.color.surfacePressed : t.color.surface, borderColor: t.color.border }]}>
      <T variant="label" numberOfLines={1}>
        {props.options.find((o) => o.value === props.value)?.label ?? ""}
      </T>
      <Icon name="chevron.down" size={12} color={t.color.textMuted} />
    </Pick>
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
