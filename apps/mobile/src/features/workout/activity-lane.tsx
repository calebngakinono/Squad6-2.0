import { StyleSheet, View } from "react-native";
import { Icon, type SFSymbol } from "@/components/icon";
import { PressScale } from "@/components/press-scale";
import { T } from "@/components/screen-text";
import { haptic } from "@/lib/haptics";
import { useTheme } from "@/theme/theme";
import { radius, size, space } from "@/theme/tokens";

type Props = {
  /** Lane number, 1 at the top, like the numbers painted on a track. */
  lane: number;
  title: string;
  /** What lets this activity earn points, said before the timer starts. */
  caption: string;
  symbol: SFSymbol;
  onPress: () => void;
  accessibilityLabel: string;
  accessibilityHint?: string;
  /** The last lane has no hairline under it (the group's closing lane line does that). */
  last?: boolean;
};

// One activity as a lane on the start line: its number, the name in big condensed caps, one line on what
// earns points, and an arrow to step on. Full width and tall, so a thumb lands on it anywhere.
export function ActivityLane({ lane, title, caption, symbol, onPress, accessibilityLabel, accessibilityHint, last = false }: Props) {
  const t = useTheme();
  return (
    <PressScale
      scaleTo={0.985}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      onPress={() => {
        haptic.tap();
        onPress();
      }}
      style={({ pressed }) => [
        styles.lane,
        !last && { borderBottomColor: t.color.border, borderBottomWidth: StyleSheet.hairlineWidth },
        pressed && { backgroundColor: t.color.surfacePressed },
      ]}
    >
      <View style={styles.number} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <T variant="metric" tone="textMuted" numeric>
          {String(lane)}
        </T>
      </View>
      <View style={styles.text}>
        <T variant="title" numberOfLines={1} style={styles.name}>
          {title}
        </T>
        <T variant="small" tone="textMuted">
          {caption}
        </T>
      </View>
      <Icon name={symbol} size={28} color={t.color.text} />
      <Icon name="arrow.right" size={20} color={t.color.textMuted} />
    </PressScale>
  );
}

const styles = StyleSheet.create({
  lane: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
    minHeight: size.tile - space.sm,
    paddingVertical: space.md,
    paddingHorizontal: space.sm,
    borderRadius: radius.field,
    borderCurve: "continuous",
  },
  number: { width: 28, alignItems: "center" },
  text: { flex: 1, gap: space.xxs },
  name: { textTransform: "uppercase", letterSpacing: 0.4 },
});
