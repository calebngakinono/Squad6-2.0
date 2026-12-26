import { useState, type ReactNode } from "react";
import { Pressable, StyleSheet, useWindowDimensions, View } from "react-native";
import Animated, { Easing, FadeIn, LinearTransition } from "react-native-reanimated";
import { Icon } from "@/components/icon";
import { T } from "@/components/screen-text";
import { TextLink } from "@/components/text-link";
import { useTheme } from "@/theme/theme";
import { layout, motion, radius, size, space, state } from "@/theme/tokens";
import { itemMenu, openPicker, openReorder, showHowTo } from "./actions";
import { Athlete, athleteWidth } from "./athlete/athlete";
import { workedByPlan, workedLine } from "./athlete/worked";
import { updateDraft } from "./draft";
import { PICTURE } from "./exercise-line";
import { ExerciseRow } from "./exercise-row";
import { addSet, estimateMinutes, removeSet, setCount, updateSet, type Plan } from "./plan";
import { newId } from "./store";
import type { WeightUnit } from "./units";

type Props = {
  plan: Plan;
  unit: WeightUnit;
  /** Said under the title. */
  children?: ReactNode;
  /** Makes this plan the open draft, before anything in it is changed. */
  hold?: () => void;
  /** Quiet links after the exercises, next to Reorder. */
  links?: ReactNode;
};

/** Room for two figures, so what they count lines up. */
const NUMBER = 28;

// A session before it starts, whatever it came from: its name with the athlete lit for what it trains, then its
// exercises. Everything is a suggestion and can be changed right here, so Start always starts what is on screen.
export function SessionView({ plan, unit, children, hold, links }: Props) {
  const t = useTheme();
  const { width, height, fontScale } = useWindowDimensions();
  const [open, setOpen] = useState<string | null>(null);
  const large = fontScale > layout.largeText;
  const count = plan.items.length;
  const worked = workedByPlan(plan);
  const tall = Math.round(Math.min(height * 0.3, 300, ((width - 2 * layout.gutter) * 0.42 * 1000) / 520));
  const edit = (fn: (p: Plan) => Plan) => {
    hold?.();
    updateDraft(fn);
  };
  const facts: [number, string][] = [
    [count, count === 1 ? "exercise" : "exercises"],
    [setCount(plan), setCount(plan) === 1 ? "set" : "sets"],
    [estimateMinutes(plan), "minutes or so"],
  ];

  return (
    <>
      <View style={[styles.hero, !large && { minHeight: tall }]}>
        <View style={styles.words}>
          <View style={styles.name}>
            <T variant={plan.title.length > 17 || width < layout.compactWidth || large ? "workoutCompact" : "workoutTitle"} accessibilityRole="header">
              {plan.title}
            </T>
            {children}
          </View>
          {count > 0 ? (
            <View accessible accessibilityLabel={`${facts[0].join(" ")}, ${facts[1].join(" ")}, about ${facts[2][0]} minutes. ${workedLine(worked)}`}>
              {facts.map(([n, label]) => (
                <View key={label} style={styles.fact}>
                  <T variant="metric" numeric style={{ minWidth: NUMBER * Math.min(fontScale, 1.5) }}>
                    {n}
                  </T>
                  <T variant="small" tone="textMuted">
                    {label}
                  </T>
                </View>
              ))}
            </View>
          ) : null}
        </View>
        {large ? null : (
          <View style={{ width: athleteWidth(tall), marginRight: -space.inset }}>
            <Athlete height={tall} worked={worked} />
          </View>
        )}
      </View>
      <View>
        {plan.items.map((item, k) => (
          <ExerciseRow
            key={item.id}
            item={item}
            unit={unit}
            open={open === item.id}
            divider={k > 0}
            onToggle={() => setOpen(open === item.id ? null : item.id)}
            onEditSet={(setId, patch) => edit((p) => updateSet(p, item.id, setId, patch))}
            onAddSet={() => edit((p) => addSet(p, item.id, newId))}
            onRemoveSet={(setId) => edit((p) => removeSet(p, item.id, setId))}
            onSwap={() => {
              hold?.();
              openPicker("draft", { swap: item.id });
            }}
            onHowTo={() => {
              hold?.();
              showHowTo(item, "draft");
            }}
            onMenu={() => {
              hold?.();
              void itemMenu("draft", plan, item);
            }}
          />
        ))}
        <Animated.View layout={LinearTransition.duration(motion.duration.base).easing(Easing.out(Easing.cubic))} entering={FadeIn}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Add an exercise"
            onPress={() => {
              hold?.();
              openPicker("draft");
            }}
            style={({ pressed }) => [styles.add, count > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: t.color.border }, pressed && styles.pressed]}
          >
            <View style={[styles.tile, { backgroundColor: t.color.surface }]}>
              <Icon name="plus" size={size.icon.action} color={t.color.accentText} />
            </View>
            <T variant="headline">Add an exercise</T>
          </Pressable>
          <View style={styles.links}>
            {count > 1 ? (
              <TextLink
                label="Reorder"
                onPress={() => {
                  hold?.();
                  openReorder("draft");
                }}
              />
            ) : null}
            {links}
          </View>
        </Animated.View>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  // The name level with the head, what it holds with the feet: neither moves when another session opens.
  hero: { flexDirection: "row", gap: space.inset },
  words: { flex: 1, justifyContent: "space-between", gap: space.md },
  name: { gap: space.sm },
  fact: { flexDirection: "row", alignItems: "baseline", gap: space.sm },
  add: { flexDirection: "row", alignItems: "center", gap: space.inset, paddingVertical: space.inset },
  tile: { width: PICTURE, height: PICTURE, borderRadius: radius.field, borderCurve: "continuous", alignItems: "center", justifyContent: "center" },
  pressed: { opacity: state.pressedOpacity },
  links: { flexDirection: "row", flexWrap: "wrap", columnGap: space.lg },
});
