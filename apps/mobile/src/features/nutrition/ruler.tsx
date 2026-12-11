import { useRef, useState, type ComponentRef } from "react";
import { Pressable, ScrollView, StyleSheet, TextInput, View, type NativeScrollEvent, type NativeSyntheticEvent } from "react-native";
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
  /** Reads a typed value back (default: a plain number). Return null when it can't be read. */
  parse?: (text: string) => number | null;
  /** A typed value goes here instead of onChange (the weight screen re-centres its ruler on it). */
  onType?: (v: number) => void;
};

const TICK = 12;

// A ruler for a number (height, weight): the value large above, a teal needle in the middle and marks that
// snap under it with a light tick each step. Swipe it, tap a mark to jump there, or tap the number to type it
// (2026-12-10: taps did nothing, so a 24 kg change meant a long swipe). Adjustable for VoiceOver.
export function Ruler({ min, max, step, value, onChange, format, unit, label, major = 10, parse = defaultParse, onType }: Props) {
  const t = useTheme();
  const count = Math.round((max - min) / step) + 1;
  const [width, setWidth] = useState(0);
  const scroller = useRef<ComponentRef<typeof ScrollView>>(null);
  const last = useRef(value);
  const placed = useRef(false);
  const index = Math.round((value - min) / step);
  const [typing, setTyping] = useState<string | null>(null);

  function fromOffset(e: NativeSyntheticEvent<NativeScrollEvent>) {
    const i = Math.max(0, Math.min(count - 1, Math.round(e.nativeEvent.contentOffset.x / TICK)));
    const v = Math.round((min + i * step) * 100) / 100;
    if (v !== last.current) {
      last.current = v;
      haptic.select();
      onChange(v);
    }
  }

  function go(raw: number) {
    const snapped = min + Math.round((raw - min) / step) * step;
    const v = Math.max(min, Math.min(max, Math.round(snapped * 100) / 100));
    last.current = v;
    onChange(v);
    scroller.current?.scrollTo({ x: Math.round((v - min) / step) * TICK, animated: true });
  }

  const nudge = (by: number) => go(value + by * step);

  function commit() {
    const v = typing === null ? null : parse(typing);
    setTyping(null);
    if (v !== null && Number.isFinite(v)) {
      haptic.select();
      if (onType) onType(v);
      else go(v);
    }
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
        {typing !== null ? (
          <TextInput
            autoFocus
            value={typing}
            onChangeText={setTyping}
            onBlur={commit}
            onSubmitEditing={commit}
            keyboardType="decimal-pad"
            returnKeyType="done"
            selectTextOnFocus
            maxLength={6}
            accessibilityLabel={`${label}${unit ? ` in ${unit}` : ""}`}
            selectionColor={t.color.accentText}
            style={[t.text("display"), styles.big, styles.input, { color: t.color.accentText, borderBottomColor: t.color.accentText }]}
          />
        ) : (
          <Pressable accessibilityRole="button" accessibilityLabel={`Type ${label.toLowerCase()}`} onPress={() => setTyping(format(value))} hitSlop={space.sm}>
            <Animated.View key={format(value)} entering={ZoomIn.duration(motion.duration.fast)}>
              <T variant="display" numeric align="center" tone="accent" style={styles.big}>
                {format(value)}
              </T>
            </Animated.View>
          </Pressable>
        )}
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
          <Pressable
            accessible={false}
            style={styles.marks}
            onPress={(e) => {
              haptic.select();
              go(min + Math.round(e.nativeEvent.locationX / TICK - 0.5) * step);
            }}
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
          </Pressable>
        </ScrollView>
        <View pointerEvents="none" style={[styles.needle, { left: width / 2 - 2, backgroundColor: t.color.accentText }]} />
      </View>
      <T variant="caption" tone="textMuted" align="center" importantForAccessibility="no">
        Swipe or tap the ruler, or tap the number to type it
      </T>
    </View>
  );
}

function defaultParse(text: string): number | null {
  const n = Number(text.replace(",", ".").replace(/[^0-9.]/g, ""));
  return text.trim() && Number.isFinite(n) ? n : null;
}

const styles = StyleSheet.create({
  marks: { flexDirection: "row" },
  input: { minWidth: 160, textAlign: "center", borderBottomWidth: 3, paddingVertical: 0 },
  wrap: { gap: space.lg },
  readout: { flexDirection: "row", alignItems: "baseline", justifyContent: "center", gap: space.sm },
  big: { fontSize: 80, lineHeight: 86, letterSpacing: -0.5 },
  track: { height: 72, justifyContent: "flex-start" },
  tickSlot: { width: TICK, alignItems: "center" },
  tick: { width: 2, borderRadius: radius.pill },
  tickLabel: { position: "absolute", top: 42, left: (TICK - 48) / 2, width: 48, textAlign: "center" },
  needle: { position: "absolute", top: -6, width: 4, height: 48, borderRadius: radius.pill },
});
