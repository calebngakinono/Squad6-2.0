import { joinParts } from "@squad-six/shared";
import { Pressable, StyleSheet, View } from "react-native";
import { Icon } from "@/components/icon";
import { T } from "@/components/screen-text";
import { useTheme } from "@/theme/theme";
import { minTouch, radius, space } from "@/theme/tokens";
import { showHowTo } from "./actions";
import { exerciseById } from "./library";
import { lastTimeLine, notesOf, targetLine } from "./lines";
import { doneCount, isDone } from "./plan";
import { RECORD_LABEL } from "./records";
import { SetTable, type SetTableProps } from "./set-table";
import { videoFor } from "./videos";

type Props = SetTableProps & {
  /** live: during the workout. review: after the finish (read-only). */
  mode: "live" | "review";
  onAddSet: () => void;
  onRemoveSet: (setId: string) => void;
  /** Opens the exercise's menu (swap, move, remove, how to). */
  onMenu: () => void;
  /** The exercise the next set belongs to (live): outlined, so it is easy to find. */
  current?: boolean;
};

// One exercise and its sets, as a ruled table (set, weight, reps, done) like a paper training log: a lane
// line opens it, the name is a condensed heading, and hairlines run between the sets. No card around it.
// The exercise the next set belongs to (live) gets a heavier opening line, so it is easy to find.
export function ExerciseCard({ item, unit, mode, onEditSet, onComplete, onUndo, onAddSet, onRemoveSet, onMenu, records, current = false }: Props) {
  const t = useTheme();
  const editable = mode !== "review";
  const target = targetLine(item);
  const last = lastTimeLine(item, unit);
  const notes = notesOf(item, unit);
  const tip = exerciseById(item.exerciseId)?.tip;
  const done = doneCount(item);
  const subtitle = joinParts(target, done > 0 && `${done} of ${item.sets.length} done`);

  const record = records ? [...records.values()][0] : undefined;

  return (
    // A rounded card per exercise (2026-12-10, replacing ruled lanes); the one the next set belongs to has a teal outline.
    <View style={[styles.block, { backgroundColor: t.color.surface, borderColor: current ? t.color.accent : "transparent" }]}>
      <View style={styles.head}>
        <View style={styles.headText}>
          <T variant="headline" accessibilityRole="header">
            {item.name}
          </T>
          {subtitle ? (
            <T variant="small" tone="textMuted">
              {subtitle}
            </T>
          ) : null}
          {record ? (
            <T variant="label" tone="accent">
              {RECORD_LABEL[record]}
            </T>
          ) : null}
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`How to do ${item.name}${videoFor(item.exerciseId) ? ", with a video" : ""}`}
          hitSlop={8}
          onPress={() => showHowTo(item, editable ? "live" : undefined)}
          style={({ pressed }) => [styles.menu, pressed && { backgroundColor: t.color.surfacePressed }]}
        >
          <Icon name={videoFor(item.exerciseId) ? "play.circle" : "info.circle"} size={22} color={t.color.text} />
        </Pressable>
        {editable && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Options for ${item.name}`}
            hitSlop={8}
            onPress={onMenu}
            style={({ pressed }) => [styles.menu, pressed && { backgroundColor: t.color.surfacePressed }]}
          >
            <Icon name="ellipsis" size={20} color={t.color.textMuted} />
          </Pressable>
        )}
      </View>

      {(last || notes.length > 0 || tip) && (
        <View style={styles.notes}>
          {notes.map((c) => (
            <T key={c.text} variant="small" tone={c.tone === "up" ? "accent" : "textMuted"}>
              {c.text}
            </T>
          ))}
          {last ? (
            <T variant="small" tone="textMuted">
              {last}
            </T>
          ) : null}
          {tip ? (
            <T variant="small" tone="textMuted">
              {tip}
            </T>
          ) : null}
        </View>
      )}

      <SetTable item={item} unit={unit} mode={mode} onEditSet={onEditSet} onComplete={onComplete} onUndo={onUndo} records={records} />

      {editable && (
        <View style={styles.footer}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Add a set of ${item.name}`}
            onPress={onAddSet}
            style={({ pressed }) => [styles.addSet, pressed && { backgroundColor: t.color.surfacePressed }]}
          >
            <Icon name="plus" size={16} color={t.color.text} />
            <T variant="label" tone="link">
              Add set
            </T>
          </Pressable>
          {mode === "live" && item.sets.some((s) => !isDone(s)) && item.sets.length > 1 && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Remove the last planned set of ${item.name}`}
              onPress={() => {
                const lastPlanned = [...item.sets].reverse().find((s) => !isDone(s));
                if (lastPlanned) onRemoveSet(lastPlanned.id);
              }}
              style={({ pressed }) => [styles.addSet, pressed && { backgroundColor: t.color.surfacePressed }]}
            >
              <Icon name="minus" size={16} color={t.color.textMuted} />
              <T variant="label" tone="textMuted">
                Remove set
              </T>
            </Pressable>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  block: { borderRadius: radius.card, borderCurve: "continuous", borderWidth: 2, padding: space.md, gap: space.sm },
  head: { flexDirection: "row", alignItems: "flex-start", gap: space.sm },
  headText: { flex: 1, gap: space.xxs },
  menu: { width: minTouch - 8, height: minTouch - 8, borderRadius: radius.pill, alignItems: "center", justifyContent: "center", marginTop: -space.xs, marginRight: -space.sm },
  notes: { gap: space.xxs },
  footer: { flexDirection: "row", gap: space.sm },
  addSet: { flexDirection: "row", alignItems: "center", gap: space.xs, minHeight: minTouch, paddingHorizontal: space.sm, borderRadius: radius.pill },
});
