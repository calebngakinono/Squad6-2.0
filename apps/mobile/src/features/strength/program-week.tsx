import { Pressable, StyleSheet, View } from "react-native";
import { T } from "@/components/screen-text";
import { haptic } from "@/lib/haptics";
import { useTheme } from "@/theme/theme";
import { borderWidth, radius, size, space } from "@/theme/tokens";
import { shortLabel } from "./program";
import type { weekAhead } from "./schedule";

type Props = {
  week: ReturnType<typeof weekAhead>;
  /** The session on each training day, by its place in what's coming. */
  labels: readonly string[];
  /** Which session is on screen, or null for something else today. */
  shown: number | null;
  onShow: (at: number) => void;
};

// The seven days ahead: a session on each training day, to open it, and the rest days between them.
export function ProgramWeek({ week, labels, shown, onShow }: Props) {
  const t = useTheme();
  return (
    <View accessibilityRole="tablist" style={styles.week}>
      {week.map(({ date, name, at }) => {
        if (at === null) {
          return (
            <View key={date.getTime()} accessible accessibilityLabel={`${name} ${date.getDate()}, rest day`} style={[styles.day, styles.rest]}>
              <T variant="caption" tone={name === "Today" ? "accent" : "textMuted"} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85} maxFontSizeMultiplier={1.1}>
                {name}
              </T>
              <T variant="metric" tone="textMuted" numeric numberOfLines={1} maxFontSizeMultiplier={1.1}>
                {date.getDate()}
              </T>
            </View>
          );
        }
        const selected = at === shown;
        return (
          <Pressable
            key={date.getTime()}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            accessibilityLabel={`${name} ${date.getDate()}, ${labels[at]}`}
            onPress={() => {
              if (!selected) haptic.select();
              onShow(at);
            }}
            style={({ pressed }) => [
              styles.day,
              styles.training,
              { backgroundColor: selected ? t.color.accentSoft : pressed ? t.color.surfacePressed : t.color.surface, borderColor: selected ? t.color.accentText : "transparent" },
            ]}
          >
            <T variant="caption" tone={selected || name === "Today" ? "accent" : "textMuted"} numberOfLines={1} maxFontSizeMultiplier={1.1}>
              {name}
            </T>
            <T variant="metric" tone={selected ? "accent" : "text"} numeric numberOfLines={1} maxFontSizeMultiplier={1.1}>
              {date.getDate()}
            </T>
            <T variant="caption" tone={selected ? "text" : "textSecondary"} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85} maxFontSizeMultiplier={1.1}>
              {shortLabel(labels[at])}
            </T>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  week: { flexDirection: "row", gap: space.xs },
  day: { alignItems: "center", paddingVertical: space.sm + borderWidth.thick, gap: space.xxs },
  rest: { flex: 1, borderTopWidth: borderWidth.thick, borderColor: "transparent" },
  training: { flex: 1.35, minHeight: size.row + space.xl, borderRadius: radius.field, borderCurve: "continuous", borderWidth: borderWidth.thick, paddingVertical: space.sm },
});
