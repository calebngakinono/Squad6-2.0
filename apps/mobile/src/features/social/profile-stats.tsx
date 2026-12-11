import { Pressable, StyleSheet, View } from "react-native";
import { T } from "@/components/screen-text";
import { useTheme } from "@/theme/theme";
import { minTouch, radius, space, state } from "@/theme/tokens";

// A profile's numbers (athlete and squad pages), 2026-12-10. They used to be four figures squeezed into one
// row between lane lines: labels broke mid-word ("FOLLOWIN / G") and the numbers sat at different heights.
// Now the competitive number gets its own line, large, and the social counts read as one line of text
// whose items wrap whole, so nothing breaks at any width or text size.

/** Season points as one large figure with what it is beside it. */
export function SeasonFigure({ points, spoken, label }: { points: string; spoken: string; label: string }) {
  const t = useTheme();
  return (
    <View style={[styles.season, { backgroundColor: t.color.surface }]} accessible accessibilityLabel={`${spoken} ${label}`}>
      <T variant="display" tone="accent" numeric numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.3} style={styles.figure}>
        {points}
      </T>
      <T variant="label" tone="textMuted" style={styles.seasonLabel}>
        {label}
      </T>
    </View>
  );
}

export type Count = { value: string; label: string; spoken?: string; onPress?: () => void };

/** "1 post · 12 followers · 8 following": each count bold, its word muted; tappable ones open their list. */
export function SocialCounts({ items }: { items: Count[] }) {
  return (
    <View style={styles.counts}>
      {items.map((c) => (
        <Pressable
          key={c.label}
          accessibilityRole={c.onPress ? "button" : "text"}
          accessibilityLabel={`${c.spoken ?? c.value} ${c.label}`}
          disabled={!c.onPress}
          onPress={c.onPress}
          hitSlop={{ top: space.xs, bottom: space.xs }}
          style={({ pressed }) => [styles.count, pressed && { opacity: state.pressedOpacity }]}
        >
          <T numeric>
            <T variant="label" numeric>
              {c.value}
            </T>
            <T tone="textMuted">{` ${c.label}`}</T>
          </T>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  season: { flexDirection: "row", alignItems: "baseline", flexWrap: "wrap", columnGap: space.sm, borderRadius: radius.card, borderCurve: "continuous", paddingVertical: space.sm, paddingHorizontal: space.md },
  figure: { flexShrink: 1 },
  seasonLabel: { flexShrink: 1 },
  counts: { flexDirection: "row", flexWrap: "wrap", columnGap: space.lg, marginVertical: -space.sm },
  count: { minHeight: minTouch, justifyContent: "center" },
});
