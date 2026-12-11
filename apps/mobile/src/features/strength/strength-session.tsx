import { useMemo, useState } from "react";
import { Alert, Platform, Pressable, StyleSheet, View } from "react-native";
import { Button } from "@/components/button";
import { ButtonRow } from "@/components/button-row";
import { Icon } from "@/components/icon";
import { T } from "@/components/screen-text";
import { useSession } from "@/lib/session";
import { completeSet, currentPlan, editSet, undoSet, updatePlan, type LocalWorkout } from "@/features/workout/store";
import { useWorkout } from "@/features/workout/use-workout";
import { useTheme } from "@/theme/theme";
import { minTouch, radius, space } from "@/theme/tokens";
import { itemMenu, openPicker, openReorder } from "./actions";
import { ExerciseCard } from "./exercise-card";
import { addSet, asRoutine, isDone, removeSet, type Plan, type PlanItem } from "./plan";
import { bestsFrom, RECORD_LABEL, sessionRecords, type RecordKind } from "./records";
import { newId, saveRoutine, useStrength } from "./store";
import { historyKey } from "./templates";
import { formatSeconds, formatWeight, type WeightUnit } from "./units";

/** The next set to do: the first planned set, in plan order. */
export function nextSet(plan: Plan) {
  for (const item of plan.items) {
    const k = item.sets.findIndex((s) => !isDone(s));
    if (k >= 0) return { item, index: k };
  }
  return null;
}

/** Only what was done, for the summary after the finish. */
export const donePart = (plan: Plan): Plan => ({
  ...plan,
  items: plan.items.map((i) => ({ ...i, sets: i.sets.filter(isDone) })).filter((i) => i.sets.length > 0),
});

// The gym part of the live workout: the plan as a log to tick off. Ticking a set (here or with Log set
// in the dock at the bottom) is what logs it, with the time of the tap. The exercise the next set
// belongs to has a heavier opening line; exercises with every set done fold into one line (tap to open), so the one
// you're on stays near the top. Personal bests are marked on the set that beat them. After the finish,
// only what was done is shown, with an offer to save it as a routine.
export function StrengthSession({ workout, open }: { workout: LocalWorkout; open: boolean; running: boolean }) {
  const t = useTheme();
  const { session } = useSession();
  const strength = useStrength(session!.user.id);
  const { unit } = strength;
  const { server } = useWorkout();
  const plan = currentPlan(workout);
  const shown = open ? plan : donePart(plan);
  const next = nextSet(plan);
  const [opened, setOpened] = useState<ReadonlySet<string>>(new Set());
  // Compared with workouts before this one (this one may already be in the history read from the server).
  const bests = useMemo(() => bestsFrom(strength.workouts, server?.id ?? null), [strength.workouts, server?.id]);

  function saveAsRoutine() {
    const done = donePart(plan);
    const store = (name: string) => {
      saveRoutine(name, asRoutine(done, newId));
      Alert.alert("Routine saved", "Find it next time under Gym.");
    };
    if (Platform.OS === "ios") Alert.prompt("Save as routine", undefined, (name) => name?.trim() && store(name), "plain-text", done.title);
    else store(done.title);
  }

  return (
    <View style={styles.wrap}>
      {shown.items.map((item) => {
        const records = sessionRecords(item, bests.get(historyKey(item.name)));
        const finished = open && item.sets.length > 0 && item.sets.every(isDone) && next?.item.id !== item.id;
        if (finished && !opened.has(item.id)) {
          return <DoneRow key={item.id} item={item} unit={unit} record={[...records.values()][0]} onPress={() => setOpened(new Set(opened).add(item.id))} />;
        }
        return (
          <ExerciseCard
            key={item.id}
            item={item}
            unit={unit}
            mode={open ? "live" : "review"}
            records={records}
            current={open && next?.item.id === item.id}
            onEditSet={(setId, patch) => editSet(item.id, setId, patch)}
            onComplete={(setId) => completeSet(item.id, setId)}
            onUndo={(setId) => undoSet(item.id, setId)}
            onAddSet={() => updatePlan((p) => addSet(p, item.id, newId))}
            onRemoveSet={(setId) => updatePlan((p) => removeSet(p, item.id, setId))}
            onMenu={() => void itemMenu("live", plan, item)}
          />
        );
      })}

      {/* Empty: one prompt; Add exercise is the big button at the bottom, so it isn't repeated here. */}
      {open && plan.items.length === 0 ? (
        <View style={[styles.empty, { backgroundColor: t.color.accentSoft }]}>
          <T variant="headline">Add your first exercise</T>
          <T variant="small">Tick each set as you finish it: that logs it. Six or more logged sets earn points.</T>
        </View>
      ) : null}
      {open && plan.items.length > 0 && (
        <ButtonRow>
          <Button label="Add exercise" variant="secondary" onPress={() => openPicker("live")} />
          {plan.items.length > 1 ? <Button label="Reorder" variant="secondary" onPress={() => openReorder("live")} /> : null}
        </ButtonRow>
      )}

      {(!open || plan.items.length > 0) && (
        <T variant="caption" tone="textMuted">
          {open ? "Each set is logged when you tick it or tap Log set. Six or more live sets earn points." : "Entered by you (manual). Weight is never used for points."}
        </T>
      )}

      {!open && shown.items.length > 0 && <Button label="Save as routine" variant="ghost" onPress={saveAsRoutine} />}
    </View>
  );
}

/** A finished exercise folded to one line: name, sets done, the top set, and a personal best if there was one. */
function DoneRow({ item, unit, record, onPress }: { item: PlanItem; unit: WeightUnit; record?: RecordKind; onPress: () => void }) {
  const t = useTheme();
  const top = topSetLine(item, unit);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${item.name}, done, ${item.sets.length} sets${top ? `, top set ${top}` : ""}${record ? `, ${RECORD_LABEL[record]}` : ""}`}
      accessibilityHint="Shows the sets"
      onPress={onPress}
      style={({ pressed }) => [styles.doneRow, { backgroundColor: pressed ? t.color.surfacePressed : t.color.surface }]}
    >
      <View style={[styles.doneMark, { backgroundColor: t.color.accent }]}>
        <Icon name="checkmark" size={14} color={t.color.onAccent} />
      </View>
      <View style={styles.doneText}>
        <T variant="label" numberOfLines={1}>
          {item.name}
        </T>
        <T variant="small" tone="textMuted" numeric>
          {[`${item.sets.length} ${item.sets.length === 1 ? "set" : "sets"}`, top].filter(Boolean).join(" · ")}
        </T>
      </View>
      {record ? (
        <T variant="label" tone="accent">
          {RECORD_LABEL[record]}
        </T>
      ) : null}
    </Pressable>
  );
}

/** "70 kg × 5" for the heaviest done set, "45s" for the longest hold, "12 reps" without weight. */
export function topSetLine(item: PlanItem, unit: WeightUnit): string | null {
  const done = item.sets.filter(isDone);
  if (done.length === 0) return null;
  if (item.measure === "time") return formatSeconds(Math.max(...done.map((s) => s.seconds ?? 0)));
  const heaviest = [...done].sort((a, b) => (b.weightKg ?? 0) - (a.weightKg ?? 0) || (b.reps ?? 0) - (a.reps ?? 0))[0];
  return heaviest.weightKg ? `${formatWeight(heaviest.weightKg, unit)} × ${heaviest.reps ?? 0}` : `${Math.max(...done.map((s) => s.reps ?? 0))} reps`;
}

const styles = StyleSheet.create({
  wrap: { gap: space.sm },
  // A finished exercise folds to a slim card like the open ones, with a teal check.
  doneRow: { flexDirection: "row", alignItems: "center", gap: space.md, minHeight: minTouch + 12, padding: space.md, paddingVertical: space.sm, borderRadius: radius.card, borderCurve: "continuous" },
  empty: { borderRadius: radius.card, borderCurve: "continuous", padding: space.md, gap: space.xs },
  doneMark: { width: 24, height: 24, borderRadius: radius.pill, alignItems: "center", justifyContent: "center" },
  doneText: { flex: 1, gap: space.xxs },
});
