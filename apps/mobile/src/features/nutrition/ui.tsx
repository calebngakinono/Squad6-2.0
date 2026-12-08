import type { MealItem } from "@squad-six/shared";
import { router } from "expo-router";
import { useEffect } from "react";
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSpring } from "react-native-reanimated";
import { Pressable, StyleSheet, View } from "react-native";
import { Icon } from "@/components/icon";
import { T } from "@/components/screen-text";
import { useTheme } from "@/theme/theme";
import { layout, motion, radius, space, state } from "@/theme/tokens";
import type { Totals } from "./model";

// Small pieces shared by the Nutrition screens. Numbers that come from an estimate carry "≈"; the
// words under each food say where its numbers came from.

/**
 * A thin track with a fill that glides to its value on a spring (first appearance and every change).
 * Over the target fills completely; never red, because eating isn't failing.
 */
export function Bar({ value, total, onBoard = false, height = 6, delay = 0 }: { value: number; total: number; onBoard?: boolean; height?: number; delay?: number }) {
  const t = useTheme();
  const reduced = useReducedMotion();
  const share = total > 0 ? Math.min(1, value / total) : 0;
  const width = useSharedValue(reduced ? share : 0);
  useEffect(() => {
    width.value = reduced ? share : withDelay(delay, withSpring(share, motion.spring.settle));
  }, [share, reduced, delay, width]);
  const fill = useAnimatedStyle(() => ({ width: `${width.value * 100}%` }));
  return (
    <View style={[styles.track, { height, backgroundColor: onBoard ? t.color.boardTrack : t.color.track }]}>
      <Animated.View style={[styles.fill, { backgroundColor: onBoard ? t.color.boardFill : t.color.accent }, fill]} />
    </View>
  );
}

const r = (n: number) => Math.round(n);

/** Protein, carbs and fat: eaten of target (or just eaten, with no targets yet). */
export function MacroRow({ eaten, target, estimated, onBoard = false }: { eaten: Totals; target: Totals | null; estimated: boolean; onBoard?: boolean }) {
  const approx = estimated ? "≈ " : "";
  const macros = [
    { key: "protein_g", label: "Protein" },
    { key: "carbs_g", label: "Carbs" },
    { key: "fat_g", label: "Fat" },
  ] as const;
  return (
    <View style={styles.macros}>
      {macros.map((m, i) => (
        <View key={m.key} style={styles.macro} accessible accessibilityLabel={`${m.label}: ${approx}${r(eaten[m.key])} grams${target ? ` of ${r(target[m.key])}` : ""}`}>
          <T variant="small" tone={onBoard ? "onBoardMuted" : "textMuted"}>
            {m.label}
          </T>
          <T variant="label" tone={onBoard ? "onBoard" : "text"} numeric>
            {approx}
            {r(eaten[m.key])}
            {target ? <T variant="small" tone={onBoard ? "onBoardMuted" : "textMuted"} numeric>{` / ${r(target[m.key])} g`}</T> : " g"}
          </T>
          {target ? <Bar value={eaten[m.key]} total={target[m.key]} onBoard={onBoard} height={4} delay={120 + i * motion.stagger} /> : null}
        </View>
      ))}
    </View>
  );
}

/** Where a food's numbers came from, in a few words. */
export function sourceText(i: Pick<MealItem, "source" | "confidence" | "estimated">): string {
  switch (i.source) {
    case "estimate":
      return `Estimate${i.confidence ? `, ${i.confidence === "high" ? "fairly sure" : i.confidence === "medium" ? "check the portion" : "unsure, please check"}` : ""} · USDA values`;
    case "usda":
      return "USDA FoodData Central";
    case "open_food_facts":
      return "Label from Open Food Facts";
    case "label":
      return "From the label";
    case "manual":
      return i.estimated ? "Your estimate" : "Entered by you";
  }
}

/** − grams + : a quick way to correct a portion. */
export function Stepper({ value, unit, onMinus, onPlus, label }: { value: string; unit: string; onMinus: () => void; onPlus: () => void; label: string }) {
  const t = useTheme();
  const button = (sign: "minus" | "plus", onPress: () => void) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${sign === "minus" ? "Less" : "More"} ${label}`}
      onPress={onPress}
      hitSlop={space.xs}
      style={({ pressed }) => [styles.step, { backgroundColor: t.color.surfaceSunken }, pressed && { opacity: state.pressedOpacity }]}
    >
      <Icon name={sign} size={16} color={t.color.text} />
    </Pressable>
  );
  return (
    <View style={styles.stepper}>
      {button("minus", onMinus)}
      <T variant="label" numeric style={styles.stepValue}>
        {value}
        <T variant="small" tone="textMuted">{` ${unit}`}</T>
      </T>
      {button("plus", onPlus)}
    </View>
  );
}

/** "Cancel" in a sheet's header. */
export function SheetCancel({ label = "Cancel" }: { label?: string }) {
  return (
    <Pressable accessibilityRole="button" onPress={() => router.back()} hitSlop={space.sm} style={styles.cancel}>
      <T variant="label" tone="accent">
        {label}
      </T>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  cancel: { minHeight: 44, justifyContent: "center" },
  track: { borderRadius: radius.pill, overflow: "hidden" },
  fill: { height: "100%", borderRadius: radius.pill },
  macros: { flexDirection: "row", gap: layout.stackGap },
  macro: { flex: 1, gap: space.xs },
  stepper: { flexDirection: "row", alignItems: "center", gap: space.sm },
  step: { width: 36, height: 36, borderRadius: radius.pill, alignItems: "center", justifyContent: "center" },
  stepValue: { minWidth: 64, textAlign: "center" },
});
