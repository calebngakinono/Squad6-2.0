import { useEffect, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from "react-native-reanimated";
import { T } from "@/components/screen-text";
import { haptic } from "@/lib/haptics";
import { useTheme } from "@/theme/theme";
import { minTouch, motion, space } from "@/theme/tokens";

type Props<V extends string | number> = {
  label: string;
  options: readonly { value: V; label: string }[];
  value: V;
  onChange: (value: V) => void;
  /** The underline's colour: brand teal, or coral inside Social. */
  tone?: "accent" | "social";
};

// A row of 2–4 mutually exclusive choices (tabs, filters), drawn as text tabs: the chosen one in full
// text colour with a short accent underline that slides along a hairline, the others muted. No pill track
// (2026-12-02: the filled track read as basic). Each option is a full-height tap target.
export function Segmented<V extends string | number>({ label, options, value, onChange, tone = "accent" }: Props<V>) {
  const t = useTheme();
  const reduced = useReducedMotion();
  const [width, setWidth] = useState(0);
  const index = Math.max(0, options.findIndex((o) => o.value === value));
  const segment = width > 0 ? width / options.length : 0;
  const x = useSharedValue(0);
  useEffect(() => {
    const to = index * segment;
    x.value = reduced ? to : withSpring(to, motion.spring.press);
  }, [index, segment, reduced, x]);
  const bar = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));

  return (
    <View
      accessibilityRole="tablist"
      accessibilityLabel={label}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={[styles.row, { borderBottomColor: t.color.border }]}
    >
      {options.map((o) => {
        const selected = o.value === value;
        return (
          <Pressable
            key={String(o.value)}
            accessibilityRole="tab"
            accessibilityLabel={o.label}
            accessibilityState={{ selected }}
            onPress={() => {
              if (!selected) haptic.select();
              onChange(o.value);
            }}
            style={styles.option}
          >
            <T variant="heading" tone={selected ? "text" : "textMuted"} style={styles.tab} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
              {o.label}
            </T>
          </Pressable>
        );
      })}
      {segment > 0 && (
        <Animated.View pointerEvents="none" style={[styles.barSlot, { width: segment }, bar]}>
          <View style={[styles.bar, { backgroundColor: tone === "social" ? t.color.social : t.color.accentText }]} />
        </Animated.View>
      )}
    </View>
  );
}

const BAR = 3;

const styles = StyleSheet.create({
  row: { flexDirection: "row", borderBottomWidth: StyleSheet.hairlineWidth },
  option: {
    flex: 1,
    minHeight: minTouch,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: space.sm,
  },
  // The underline sits on the hairline, centred under the chosen option and narrower than it.
  // Condensed caps, a size down from section headings so four tabs fit at large text.
  tab: { fontSize: 16, lineHeight: 20 },
  barSlot: { position: "absolute", left: 0, bottom: -StyleSheet.hairlineWidth, alignItems: "center" },
  bar: { width: "56%", height: BAR, borderRadius: BAR },
});
