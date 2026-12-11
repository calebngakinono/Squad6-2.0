import type { MealItem } from "@squad-six/shared";
import { router } from "expo-router";
import { useEffect } from "react";
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSpring } from "react-native-reanimated";
import type { ReactNode } from "react";
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { Icon } from "@/components/icon";
import { T } from "@/components/screen-text";
import { useTheme } from "@/theme/theme";
import { motion, radius, space, state } from "@/theme/tokens";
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
      <Animated.View style={[styles.fill, { backgroundColor: onBoard ? t.color.boardFill : t.color.accentText }, fill]} />
    </View>
  );
}

const r = (n: number) => Math.round(n);

/**
 * A ruled block: a 2pt lane line on top and the content under it, with no box. The Nutrition screens
 * use it for Fuel, Water, scans and suggestions instead of cards.
 */
export function LaneBlock({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const t = useTheme();
  return <View style={[styles.lane, { borderTopColor: t.color.borderStrong }, style]}>{children}</View>;
}

/**
 * A big condensed figure (calories left, a target, a total). Capped so it can't outgrow the screen at the
 * largest text sizes; the number itself is always spoken by the caller's accessibility label.
 */
export function Figure({ children, size = 88, tone = "text", onBoard = false }: { children: ReactNode; size?: number; tone?: "text" | "accent"; onBoard?: boolean }) {
  return (
    <T
      variant="display"
      tone={onBoard ? "onBoard" : tone}
      numeric
      maxFontSizeMultiplier={1.2}
      adjustsFontSizeToFit
      numberOfLines={1}
      style={{ fontSize: size, lineHeight: size + 2, letterSpacing: -1 }}
    >
      {children}
    </T>
  );
}

/**
 * Protein, carbs and fat: eaten of target (or just eaten, with no targets yet), as three ruled columns
 * under a lane line, each with its own small track.
 */
export function MacroRow({ eaten, target, estimated, onBoard = false }: { eaten: Totals; target: Totals | null; estimated: boolean; onBoard?: boolean }) {
  const t = useTheme();
  const approx = estimated ? "≈ " : "";
  const macros = [
    { key: "protein_g", label: "Protein" },
    { key: "carbs_g", label: "Carbs" },
    { key: "fat_g", label: "Fat" },
  ] as const;
  return (
    <View style={[styles.macros, { borderTopColor: onBoard ? t.color.onBoardMuted : t.color.borderStrong }]}>
      {macros.map((m, i) => (
        <View
          key={m.key}
          style={[styles.macro, i > 0 && { borderLeftColor: t.color.border, borderLeftWidth: StyleSheet.hairlineWidth, paddingLeft: space.md }]}
          accessible
          accessibilityLabel={`${m.label}: ${approx}${r(eaten[m.key])} grams${target ? ` of ${r(target[m.key])}` : ""}`}
        >
          <T variant="heading" tone={onBoard ? "onBoardMuted" : "textMuted"} style={styles.macroLabel}>
            {m.label}
          </T>
          <T variant="metric" tone={onBoard ? "onBoard" : "text"} numeric maxFontSizeMultiplier={1.3}>
            {approx}
            {r(eaten[m.key])}
            <T variant="small" tone={onBoard ? "onBoardMuted" : "textMuted"} numeric>{target ? ` / ${r(target[m.key])} g` : " g"}</T>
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
      <T variant="label" tone="text">
        {label}
      </T>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  cancel: { minHeight: 44, justifyContent: "center" },
  track: { borderRadius: radius.pill, overflow: "hidden" },
  fill: { height: "100%", borderRadius: radius.pill },
  lane: { paddingTop: space.sm, gap: space.md },
  macros: { flexDirection: "row", borderTopWidth: StyleSheet.hairlineWidth, paddingTop: space.md },
  macro: { flex: 1, gap: space.xs },
  macroLabel: { fontSize: 14, lineHeight: 18 },
  stepper: { flexDirection: "row", alignItems: "center", gap: space.sm },
  step: { width: 36, height: 36, borderRadius: radius.pill, alignItems: "center", justifyContent: "center" },
  stepValue: { minWidth: 64, textAlign: "center" },
});
