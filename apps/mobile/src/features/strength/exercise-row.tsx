import { useEffect, useEffectEvent, useRef, type ComponentRef } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Animated, { Easing, FadeIn, LinearTransition } from "react-native-reanimated";
import { Icon } from "@/components/icon";
import { useReveal } from "@/components/screen";
import { T } from "@/components/screen-text";
import { haptic } from "@/lib/haptics";
import { useTheme } from "@/theme/theme";
import { minTouch, motion, radius, size, space, state } from "@/theme/tokens";
import { showHowTo } from "./actions";
import { MusclePicture } from "./athlete/athlete";
import { exerciseById } from "./library";
import { lastTimeLine, notesOf, targetLine, weightLine } from "./lines";
import type { PlanItem, SetPatch } from "./plan";
import { SetTable } from "./set-table";
import type { WeightUnit } from "./units";
import { videoFor } from "./videos";

type Props = {
  item: PlanItem;
  unit: WeightUnit;
  open: boolean;
  divider: boolean;
  onToggle: () => void;
  onEditSet: (setId: string, patch: SetPatch) => void;
  onAddSet: () => void;
  onRemoveSet: (setId: string) => void;
  onSwap: () => void;
  /** Everything else that can be done with it. */
  onMenu: () => void;
};

/** The square picture in front of an exercise. */
export const PICTURE = 56;
const easing = LinearTransition.duration(motion.duration.base).easing(Easing.out(Easing.cubic));

// One exercise of a session that hasn't started: what it trains, what to do and today's weight. The picture opens the
// exercise (video, how to, your numbers); the rest of the row opens its sets, to change them here.
export function ExerciseRow({ item, unit, open, divider, onToggle, onEditSet, onAddSet, onRemoveSet, onSwap, onMenu }: Props) {
  const t = useTheme();
  const exercise = exerciseById(item.exerciseId);
  const video = videoFor(item.exerciseId);
  const target = targetLine(item) ?? `${item.sets.length} ${item.sets.length === 1 ? "set" : "sets"}`;
  const weight = weightLine(item, unit);
  const notes = notesOf(item, unit);
  const last = lastTimeLine(item, unit);
  const whole = useRef<ComponentRef<typeof View>>(null);
  const reveal = useReveal();
  const show = useEffectEvent(() => reveal(whole.current));
  const count = item.sets.length;
  // Opened near the bottom, or a set longer now: its sets shouldn't end up behind the Start button.
  useEffect(() => {
    if (open) show();
  }, [open, count]);
  return (
    <Animated.View layout={easing} style={divider && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: t.color.border }}>
      <View ref={whole}>
        <View style={styles.row}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`How to do ${item.name}${video ? ", with a video" : ""}`}
            onPress={() => showHowTo(item)}
            style={({ pressed }) => [styles.picture, pressed && styles.pressed]}
          >
            <MusclePicture muscles={exercise?.muscles ?? []} side={PICTURE} />
            {video ? (
              <View style={[styles.play, { backgroundColor: t.color.background }]}>
                <Icon name="play.fill" size={10} color={t.color.text} />
              </View>
            ) : null}
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: open }}
            accessibilityLabel={[item.name, target, weight ? `${weight} ${unit}` : null, ...notes.map((n) => n.short ?? n.text)].filter(Boolean).join(", ")}
            accessibilityHint={open ? "Closes its sets" : "Shows its sets, to change them"}
            onPress={() => {
              haptic.select();
              onToggle();
            }}
            style={({ pressed }) => [styles.main, pressed && styles.pressed]}
          >
            <View style={styles.words}>
              <T variant="headline">{item.name}</T>
              <T variant="small" tone="textMuted">
                {target}
              </T>
              {open
                ? null
                : notes.map((n) => (
                    <T key={n.text} variant="small" tone={n.tone === "up" ? "accent" : "textSecondary"}>
                      {n.short ?? n.text}
                    </T>
                  ))}
            </View>
            {weight ? (
              <View style={styles.weight}>
                <T variant="metric" numeric>
                  {weight}
                </T>
                <T variant="caption" tone="textMuted">
                  {unit}
                </T>
              </View>
            ) : null}
            <Icon name={open ? "chevron.up" : "chevron.down"} size={size.icon.detail - 2} color={t.color.textMuted} />
          </Pressable>
        </View>
        {open ? (
          <Animated.View entering={FadeIn.duration(motion.duration.slow)} style={styles.sets}>
            {notes.length > 0 || last ? (
              <View>
                {notes.map((n) => (
                  <T key={n.text} variant="small" tone={n.tone === "up" ? "accent" : "textSecondary"}>
                    {n.text}
                  </T>
                ))}
                {last ? (
                  <T variant="small" tone="textMuted">
                    {last}
                  </T>
                ) : null}
              </View>
            ) : null}
            <SetTable
              item={item}
              unit={unit}
              mode="plan"
              onEditSet={(setId, patch) => {
                onEditSet(setId, patch);
                return null;
              }}
              onRemoveSet={onRemoveSet}
            />
            <View style={styles.actions}>
              <Action icon="plus" label="Add set" name={`Add a set of ${item.name}`} onPress={onAddSet} />
              <Action icon="arrow.left.arrow.right" label="Swap" name={`Swap ${item.name}`} onPress={onSwap} />
              <View style={styles.grow} />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`More for ${item.name}`}
                onPress={onMenu}
                style={({ pressed }) => [styles.more, pressed && { backgroundColor: t.color.surfacePressed }]}
              >
                <Icon name="ellipsis" size={size.icon.action} color={t.color.text} />
              </Pressable>
            </View>
          </Animated.View>
        ) : null}
      </View>
    </Animated.View>
  );
}

function Action({ icon, label, name, onPress }: { icon: "plus" | "arrow.left.arrow.right"; label: string; name: string; onPress: () => void }) {
  const t = useTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={name} onPress={onPress} style={({ pressed }) => [styles.action, { backgroundColor: pressed ? t.color.surfacePressed : t.color.surface }]}>
      <Icon name={icon} size={size.icon.detail - 2} color={t.color.accentText} />
      <T variant="label">{label}</T>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center" },
  picture: { paddingVertical: space.inset, paddingRight: space.inset },
  pressed: { opacity: state.pressedOpacity },
  play: { position: "absolute", right: space.inset - 5, bottom: space.inset - 5, width: 22, height: 22, borderRadius: radius.pill, alignItems: "center", justifyContent: "center" },
  main: { flex: 1, flexDirection: "row", alignItems: "center", gap: space.inset, minHeight: PICTURE + 2 * space.inset, paddingVertical: space.sm },
  words: { flex: 1, gap: space.xxs },
  weight: { flexDirection: "row", alignItems: "baseline", gap: space.xs },
  sets: { gap: space.sm, paddingBottom: space.md },
  actions: { flexDirection: "row", alignItems: "center", gap: space.sm },
  action: { flexDirection: "row", alignItems: "center", gap: space.sm, minHeight: minTouch, paddingHorizontal: space.md, borderRadius: radius.field, borderCurve: "continuous" },
  grow: { flex: 1 },
  more: { width: minTouch, height: minTouch, borderRadius: radius.pill, alignItems: "center", justifyContent: "center" },
});
