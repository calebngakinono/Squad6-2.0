import { Children, cloneElement, isValidElement, type ReactElement, type ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { Icon } from "@/components/icon";
import { T } from "@/components/screen-text";
import { haptic } from "@/lib/haptics";
import { useTheme } from "@/theme/theme";
import { borderWidth, motion, radius, size, space, state } from "@/theme/tokens";

type Props = {
  label: string;
  selected: boolean;
  onPress: () => void;
  /** radio: one of a set. Otherwise a checkbox: any number of a set. */
  radio?: boolean;
  disabled?: boolean;
  /** One short muted line under the label ("Chest, shoulders, triceps"). */
  detail?: string;
  /** Set by ChoiceGroup: a hairline above every row but the first. */
  divider?: boolean;
};

/**
 * The answers to one question: a single list with hairlines between rows, for onboarding and other short sets of
 * written-out options. Every Choice belongs in one. Use Pill for one-word options and Segmented to switch a view.
 */
export function ChoiceGroup({ children }: { children: ReactNode }) {
  const t = useTheme();
  const rows = Children.toArray(children).filter(isValidElement) as ReactElement<Props>[];
  return (
    <View accessibilityRole={rows[0]?.props.radio ? "radiogroup" : undefined} style={[styles.group, { backgroundColor: t.color.surface }]}>
      {rows.map((row, i) => cloneElement(row, { divider: i > 0 }))}
    </View>
  );
}

/** One answer. Picked, it is yours: mint words on the "you" tint and a filled mark. */
export function Choice({ label, selected, onPress, radio = false, disabled = false, detail, divider = false }: Props) {
  const t = useTheme();
  const shape = radio ? styles.round : styles.square;
  return (
    <Pressable
      accessibilityRole={radio ? "radio" : "checkbox"}
      accessibilityLabel={detail ? `${label}, ${detail}` : label}
      accessibilityState={radio ? { selected, disabled } : { checked: selected, disabled }}
      disabled={disabled}
      onPress={() => {
        haptic.select();
        onPress();
      }}
      style={({ pressed }) => [
        styles.row,
        divider && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: t.color.border },
        { backgroundColor: selected ? t.color.accentSoft : pressed ? t.color.surfacePressed : "transparent" },
        disabled && styles.disabled,
      ]}
    >
      <View style={styles.text}>
        <T tone={selected ? "accent" : "text"}>{label}</T>
        {detail ? (
          <T variant="small" tone="textMuted">
            {detail}
          </T>
        ) : null}
      </View>
      <View
        style={[styles.mark, shape, { borderColor: selected ? t.color.accentText : t.color.borderStrong }]}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        {selected ? (
          <Animated.View entering={FadeIn.duration(motion.duration.fast)} style={[StyleSheet.absoluteFill, styles.filled, shape, { backgroundColor: t.color.accentText }]}>
            <Icon name="checkmark" size={size.icon.detail - 3} color={t.color.accentSoft} />
          </Animated.View>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  group: { borderRadius: radius.card, borderCurve: "continuous", overflow: "hidden" },
  row: { flexDirection: "row", alignItems: "center", gap: space.md, minHeight: size.row, paddingHorizontal: space.md, paddingVertical: space.sm + space.xs },
  disabled: { opacity: state.disabledOpacity },
  text: { flex: 1, gap: space.xxs },
  mark: { width: size.mark + 2, height: size.mark + 2, borderWidth: borderWidth.thick },
  round: { borderRadius: radius.pill },
  square: { borderRadius: 7 },
  // Covers the outline too, so the mark reads as one solid disc.
  filled: { margin: -borderWidth.thick, alignItems: "center", justifyContent: "center" },
});
