import { StyleSheet, View } from "react-native";
import Animated, { ZoomIn } from "react-native-reanimated";
import { PressScale } from "@/components/press-scale";
import { T } from "@/components/screen-text";
import { haptic } from "@/lib/haptics";
import { useTheme } from "@/theme/theme";
import { borderWidth, motion, radius, size, space } from "@/theme/tokens";

type Props = {
  label: string;
  selected: boolean;
  onPress: () => void;
  /** radio: one of a set. Otherwise a checkbox: any number of a set. */
  radio?: boolean;
  disabled?: boolean;
  /** One short muted line under the label ("Chest, shoulders, triceps"). */
  detail?: string;
};

// A full-width answer row: onboarding questions and other short lists of written-out options. A plain
// well until picked; picked, it is yours: a volt outline and label on the "you" tint, and a mark that pops in. Use Pill for
// one-word options and Segmented to switch a view.
export function Choice({ label, selected, onPress, radio = false, disabled = false, detail }: Props) {
  const t = useTheme();
  return (
    <PressScale
      accessibilityRole={radio ? "radio" : "checkbox"}
      accessibilityLabel={detail ? `${label}, ${detail}` : label}
      accessibilityState={radio ? { selected, disabled } : { checked: selected, disabled }}
      disabled={disabled}
      scaleTo={0.98}
      onPress={() => {
        haptic.select();
        onPress();
      }}
      style={({ pressed }) => [
        styles.row,
        {
          backgroundColor: selected ? t.color.accentSoft : pressed ? t.color.surfacePressed : t.color.surface,
          // Same border width either way, so the label never shifts when selected.
          borderColor: selected ? t.color.accentText : "transparent",
        },
      ]}
    >
      {detail ? (
        <View style={[styles.label, styles.text]}>
          <T variant="label" tone={selected ? "accent" : "text"}>{label}</T>
          <T variant="small" tone="textMuted">
            {detail}
          </T>
        </View>
      ) : (
        <T style={styles.label} variant="label" tone={selected ? "accent" : "text"}>
          {label}
        </T>
      )}
      <View
        style={[styles.mark, radio ? styles.round : styles.square, { borderColor: selected ? t.color.accentText : t.color.borderStrong }]}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        {selected ? (
          <Animated.View
            entering={ZoomIn.springify().damping(motion.spring.settle.damping).stiffness(motion.spring.settle.stiffness)}
            style={[StyleSheet.absoluteFill, styles.filled, radio ? styles.round : styles.square, { backgroundColor: t.color.accentText }]}
          >
            <View style={[styles.tick, { borderColor: t.color.accentSoft }]} />
          </Animated.View>
        ) : null}
      </View>
    </PressScale>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
    minHeight: size.control + space.xs,
    paddingHorizontal: space.md + space.xs,
    paddingVertical: space.sm + space.xs,
    borderRadius: radius.tile,
    borderCurve: "continuous",
    borderWidth: borderWidth.thick,
  },
  mark: { width: size.mark + 2, height: size.mark + 2, borderWidth: borderWidth.thick, alignItems: "center", justifyContent: "center" },
  round: { borderRadius: radius.pill },
  square: { borderRadius: 7 },
  // Covers the outline too, so the mark reads as one solid accent disc.
  filled: { margin: -borderWidth.thick, alignItems: "center", justifyContent: "center" },
  // A check drawn with two borders, rotated (no icon library yet).
  tick: {
    width: size.markDot + 1,
    height: size.markDot / 2 + 1,
    borderLeftWidth: borderWidth.thick + 0.5,
    borderBottomWidth: borderWidth.thick + 0.5,
    transform: [{ translateY: -space.xxs / 2 }, { rotate: "-45deg" }],
  },
  label: { flex: 1 },
  text: { gap: space.xxs },
});
