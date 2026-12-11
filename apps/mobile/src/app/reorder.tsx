import { router, Stack, useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { GestureDetector, GestureHandlerRootView, usePanGesture } from "react-native-gesture-handler";
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, type SharedValue } from "react-native-reanimated";
import { Icon } from "@/components/icon";
import { Screen } from "@/components/screen";
import { T } from "@/components/screen-text";
import { haptic } from "@/lib/haptics";
import { applyTo, type Target } from "@/features/strength/actions";
import { useDraft } from "@/features/strength/draft";
import { doneCount, moveTo, reorderItems, type PlanItem } from "@/features/strength/plan";
import { currentPlan } from "@/features/workout/store";
import { useWorkout } from "@/features/workout/use-workout";
import { useTheme } from "@/theme/theme";
import { motion, space, state } from "@/theme/tokens";

const ROW = 68; // every row is the same height, so a drag maps straight to a place in the list
const SLOT = ROW; // lanes sit edge to edge, divided by hairlines

// Reorder the exercises by dragging the handle on the right. They are numbered lanes between two lane
// lines; the dragged one lifts onto a raised surface. Every other row slides out of the way as
// you go, and the new order is saved the moment you let go (to the plan before starting, or to the open
// workout, where sets already done stay with their exercise). VoiceOver users get Move up / Move down
// actions on each row instead.
export default function ReorderScreen() {
  const t = useTheme();
  const { target: raw } = useLocalSearchParams<{ target?: string }>();
  const target: Target = raw === "live" ? "live" : "draft";
  const draft = useDraft();
  const { workout } = useWorkout();
  const plan = target === "draft" ? draft?.plan : workout ? currentPlan(workout) : null;
  const items = useMemo(() => plan?.items ?? [], [plan]);
  const [order, setOrder] = useState(() => items.map((i) => i.id));
  const [dragging, setDragging] = useState<string | null>(null);
  // Where the dragged row is drawn (its top, following the finger).
  const dragTop = useSharedValue(0);
  // The order while a drag is under way, kept outside render so fast moves never read a stale list.
  const live = useRef<string[]>([]);

  const save = (ids: string[]) => {
    setOrder(ids);
    applyTo(target, (p) => reorderItems(p, ids));
  };

  // Exercises added or removed elsewhere join or leave the list.
  const byId = new Map(items.map((i) => [i.id, i]));
  const ids = [...order.filter((id) => byId.has(id)), ...items.map((i) => i.id).filter((id) => !order.includes(id))];
  const rows = ids.map((id) => byId.get(id)!);

  return (
    <GestureHandlerRootView style={styles.root}>
    <Screen header scrollEnabled={!dragging}>
      <Stack.Screen
        options={{
          headerShown: true,
          title: "Reorder",
          presentation: "modal",
          // A swipe down on the sheet would fight a drag down the list.
          gestureEnabled: false,
          headerRight: () => (
            <Pressable accessibilityRole="button" onPress={() => router.back()} hitSlop={space.sm} style={({ pressed }) => [styles.done, pressed && { opacity: state.pressedOpacity }]}>
              <T variant="label" tone="text">
                Done
              </T>
            </Pressable>
          ),
        }}
      />
      <T variant="small" tone="textMuted">
        Drag the handle to move an exercise.
      </T>
      <View style={[styles.lanes, { height: rows.length * SLOT + 4, borderColor: t.color.borderStrong }]}>
        {rows.map((item, index) => (
          <Row
            key={item.id}
            item={item}
            index={index}
            count={rows.length}
            dragging={dragging === item.id}
            dragTop={dragTop}
            onStart={() => {
              haptic.select();
              live.current = ids;
              setDragging(item.id);
            }}
            onHover={(to) => {
              const from = live.current.indexOf(item.id);
              if (from >= 0 && to !== from) {
                haptic.select();
                live.current = moveTo(live.current, from, to);
                setOrder(live.current);
              }
            }}
            onEnd={() => {
              setDragging(null);
              save(live.current);
            }}
            onMove={(by) => save(moveTo(ids, index, index + by))}
          />
        ))}
      </View>
    </Screen>
    </GestureHandlerRootView>
  );
}

type RowProps = {
  item: PlanItem;
  index: number;
  count: number;
  dragging: boolean;
  dragTop: SharedValue<number>;
  onStart: () => void;
  /** The place under the finger changed. */
  onHover: (to: number) => void;
  onEnd: () => void;
  onMove: (by: -1 | 1) => void;
};

function Row({ item, index, count, dragging, dragTop, onStart, onHover, onEnd, onMove }: RowProps) {
  const t = useTheme();
  const reduced = useReducedMotion();
  const top = useSharedValue(index * SLOT);
  useEffect(() => {
    if (dragging) return;
    top.set(reduced ? index * SLOT : withSpring(index * SLOT, motion.spring.settle));
  }, [index, dragging, reduced, top]);

  // The drag, on the handle. A native pan gesture, so once it starts the list's scroll view and the
  // sheet can't take the touch away. Callbacks run on the JS thread (the list order is React state).
  const start = useRef(0);
  const pan = usePanGesture({
    runOnJS: true,
    minDistance: 0,
    onActivate: () => {
      start.current = index * SLOT;
      dragTop.set(start.current);
      onStart();
    },
    onUpdate: (e) => {
      const y = Math.max(-SLOT / 2, Math.min((count - 0.5) * SLOT, start.current + e.translationY));
      dragTop.set(y);
      onHover(Math.max(0, Math.min(count - 1, Math.round(y / SLOT))));
    },
    onDeactivate: () => {
      // Spring into its slot from where it was let go.
      top.set(dragTop.get());
      onEnd();
    },
  });

  const style = useAnimatedStyle(() => ({
    transform: [{ translateY: dragging ? dragTop.get() : top.get() }, { scale: dragging ? 1.03 : 1 }],
    zIndex: dragging ? 2 : 1,
  }));

  const done = doneCount(item);
  return (
    <Animated.View
      style={[
        styles.row,
        dragging ? { backgroundColor: t.color.surfaceRaised, borderColor: t.color.borderStrong, borderWidth: 2 } : { borderBottomColor: t.color.border, borderBottomWidth: StyleSheet.hairlineWidth },
        style,
      ]}
      accessible
      accessibilityLabel={`${item.name}, ${index + 1} of ${count}`}
      accessibilityActions={[...(index > 0 ? [{ name: "up", label: "Move up" }] : []), ...(index < count - 1 ? [{ name: "down", label: "Move down" }] : [])]}
      onAccessibilityAction={(e) => onMove(e.nativeEvent.actionName === "up" ? -1 : 1)}
    >
      <T variant="metric" tone="textMuted" numeric style={styles.number}>
        {index + 1}
      </T>
      <View style={styles.text}>
        <T variant="label" numberOfLines={1}>
          {item.name}
        </T>
        <T variant="small" tone="textMuted" numberOfLines={1}>
          {done > 0 ? `${done} of ${item.sets.length} sets done` : `${item.sets.length} ${item.sets.length === 1 ? "set" : "sets"}`}
        </T>
      </View>
      <GestureDetector gesture={pan}>
        <View style={styles.handle} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <Icon name="line.3.horizontal" size={22} color={t.color.textMuted} />
        </View>
      </GestureDetector>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  row: {
    position: "absolute",
    left: 0,
    right: 0,
    height: ROW,
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
    paddingLeft: space.sm,
  },
  // Rows reach a little past the gutter (like a ListGroup) so the lifted row has room.
  lanes: { borderTopWidth: 2, borderBottomWidth: 2, marginHorizontal: -space.sm },
  number: { minWidth: 32 },
  text: { flex: 1, gap: space.xxs },
  handle: { width: 56, height: ROW, alignItems: "center", justifyContent: "center" },
  done: { minHeight: 44, minWidth: 44, alignItems: "center", justifyContent: "center" },
});
