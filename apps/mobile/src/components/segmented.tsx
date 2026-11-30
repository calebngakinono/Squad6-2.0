import { useEffect, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from "react-native-reanimated";
import { T } from "@/components/screen-text";
import { haptic } from "@/lib/haptics";
import { elevationStyle, useTheme } from "@/theme/theme";
import { minTouch, motion, radius, space } from "@/theme/tokens";

type Props<V extends string | number> = {
  label: string;
  options: readonly { value: V; label: string }[];
  value: V;
  onChange: (value: V) => void;
};

// A row of 2–4 mutually exclusive choices (tabs, filters). Each option is a full-height tap target.
// The selected option is a teal thumb that slides along the track on a spring.
export function Segmented<V extends string | number>({ label, options, value, onChange }: Props<V>) {
  const t = useTheme();
  const reduced = useReducedMotion();
  const [width, setWidth] = useState(0);
  const index = Math.max(0, options.findIndex((o) => o.value === value));
  const segment = width > 0 ? (width - PAD * 2 - PAD * (options.length - 1)) / options.length : 0;
  const x = useSharedValue(0);
  useEffect(() => {
    const to = index * (segment + PAD);
    x.value = reduced ? to : withSpring(to, motion.spring.press);
  }, [index, segment, reduced, x]);
  const thumb = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));

  return (
    <View
      accessibilityRole="tablist"
      accessibilityLabel={label}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={[styles.track, { backgroundColor: t.color.track }]}
    >
      {segment > 0 && (
        <Animated.View
          pointerEvents="none"
          style={[styles.thumb, { width: segment, backgroundColor: t.color.accent }, elevationStyle(t.elevation.thumb, t.color), thumb]}
        />
      )}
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
            hitSlop={{ top: PAD, bottom: PAD }}
            style={styles.option}
          >
            <T variant="label" tone={selected ? "onAccent" : "textMuted"} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
              {o.label}
            </T>
          </Pressable>
        );
      })}
    </View>
  );
}

const PAD = space.xs;

const styles = StyleSheet.create({
  track: { flexDirection: "row", borderRadius: radius.pill, padding: PAD, gap: PAD },
  thumb: { position: "absolute", top: PAD, bottom: PAD, left: PAD, borderRadius: radius.pill },
  option: {
    flex: 1,
    // With the track padding (and hitSlop) each option is a full minTouch tall.
    minHeight: minTouch - PAD * 2,
    borderRadius: radius.pill,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: space.sm,
    paddingVertical: space.xs,
  },
});
