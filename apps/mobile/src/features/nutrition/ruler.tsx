import { useRef, useState, type ComponentRef } from "react";
import { ScrollView, StyleSheet, View, type NativeScrollEvent, type NativeSyntheticEvent } from "react-native";
import Animated, { ZoomIn } from "react-native-reanimated";
import { T } from "@/components/screen-text";
import { haptic } from "@/lib/haptics";
import { useTheme } from "@/theme/theme";
import { motion, radius, space } from "@/theme/tokens";

type Props = {
  /** Smallest and largest value, and the step between marks. */
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (v: number) => void;
  /** The value as shown large ("72.5", "5′ 9″"). */
  format: (v: number) => string;
  unit?: string;
  /** Spoken name, e.g. "Weight". */
  label: string;
  /** Every how many marks a long, labelled mark goes. */
  major?: number;
};

const TICK = 12;

// A ruler to swipe for a number (height, weight): the value large above, an accent needle in the middle and
// marks that snap under it with a light tick each step. Adjustable for VoiceOver (swipe up or down).
export function Ruler({ min, max, step, value, onChange, format, unit, label, major = 10 }: Props) {
  const t = useTheme();
  const count = Math.round((max - min) / step) + 1;
  const [width, setWidth] = useState(0);
  const scroller = useRef<ComponentRef<typeof ScrollView>>(null);
  const last = useRef(value);
  const placed = useRef(false);
  const index = Math.round((value - min) / step);

  function fromOffset(e: NativeSyntheticEvent<NativeScrollEvent>) {
    const i = Math.max(0, Math.min(count - 1, Math.round(e.nativeEvent.contentOffset.x / TICK)));
    const v = Math.round((min + i * step) * 100) / 100;
    if (v !== last.current) {
      last.current = v;
      haptic.select();
      onChange(v);
    }
  }

  function nudge(by: number) {
    const v = Math.max(min, Math.min(max, Math.round((value + by * step) * 100) / 100));
    last.current = v;
    onChange(v);
    scroller.current?.scrollTo({ x: Math.round((v - min) / step) * TICK, animated: true });
  }

  return (
    <View
      style={styles.wrap}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityValue={{ text: `${format(value)}${unit ? ` ${unit}` : ""}` }}
      accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
      onAccessibilityAction={(e) => nudge(e.nativeEvent.actionName === "increment" ? 1 : -1)}
    >
      <View style={styles.readout}>
        <Animated.View key={format(value)} entering={ZoomIn.duration(motion.duration.fast)}>
          <T variant="display" numeric align="center" tone="accent" style={styles.big}>
            {format(value)}
          </T>
        </Animated.View>
        {unit ? (
          <T variant="headline" tone="textMuted">
            {unit}
          </T>
        ) : null}
      </View>
      <View
        style={styles.track}
        onLayout={(e) => {
          setWidth(e.nativeEvent.layout.width);
          if (!placed.current) {
            placed.current = true;
            requestAnimationFrame(() => scroller.current?.scrollTo({ x: index * TICK, animated: false }));
          }
        }}
      >
        <ScrollView
          ref={scroller}
          horizontal
          showsHorizontalScrollIndicator={false}
          snapToInterval={TICK}
          decelerationRate="fast"
          scrollEventThrottle={16}
          onScroll={fromOffset}
          contentContainerStyle={{ paddingHorizontal: Math.max(0, width / 2 - TICK / 2) }}
        >
          {Array.from({ length: count }, (_, i) => {
            const long = i % major === 0;
            return (
              <View key={i} style={styles.tickSlot}>
                <View style={[styles.tick, { height: long ? 36 : 18, backgroundColor: long ? t.color.textMuted : t.color.border }]} />
                {long ? (
                  <T variant="caption" tone="textMuted" numberOfLines={1} style={styles.tickLabel}>
                    {format(min + i * step)}
                  </T>
                ) : null}
              </View>
            );
          })}
        </ScrollView>
        <View pointerEvents="none" style={[styles.needle, { left: width / 2 - 2, backgroundColor: t.color.accentText }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.lg },
  readout: { flexDirection: "row", alignItems: "baseline", justifyContent: "center", gap: space.sm },
  big: { fontSize: 80, lineHeight: 86, letterSpacing: -0.5 },
  track: { height: 72, justifyContent: "flex-start" },
  tickSlot: { width: TICK, alignItems: "center" },
  tick: { width: 2, borderRadius: radius.pill },
  tickLabel: { position: "absolute", top: 42, left: (TICK - 48) / 2, width: 48, textAlign: "center" },
  needle: { position: "absolute", top: -6, width: 4, height: 48, borderRadius: radius.pill },
});
