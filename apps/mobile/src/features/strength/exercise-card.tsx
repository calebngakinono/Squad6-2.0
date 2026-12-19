import { Alert, Pressable, StyleSheet, View } from "react-native";
import { Icon } from "@/components/icon";
import { T } from "@/components/screen-text";
import { haptic } from "@/lib/haptics";
import { useTheme } from "@/theme/theme";
import { minTouch, radius, space } from "@/theme/tokens";
import { showHowTo } from "./actions";
import { exerciseById } from "./library";
import { videoFor } from "./videos";
import { NumberField } from "./number-field";
import { doneCount, isDone, type PlanItem, type PlanSet } from "./plan";
import { RECORD_LABEL, type RecordKind } from "./records";
import { formatSeconds, formatWeight, fromKg, toKg, trim, weightStep, type WeightUnit } from "./units";

type Mode = "plan" | "live" | "review";

type Props = {
  item: PlanItem;
  unit: WeightUnit;
  /** plan: before starting (edit numbers, no Done). live: during the workout. review: after the finish (read-only). */
  mode: Mode;
  onEditSet: (setId: string, patch: Partial<Pick<PlanSet, "reps" | "seconds" | "weightKg">>) => string | null;
  onComplete?: (setId: string) => string | null;
  onUndo?: (setId: string) => void;
  onAddSet: () => void;
  onRemoveSet: (setId: string) => void;
  /** Opens the exercise's menu (swap, move, remove, how to). */
  onMenu: () => void;
  /** Done sets that set a personal best (live and review). */
  records?: ReadonlyMap<string, RecordKind>;
  /** The exercise the next set belongs to (live): outlined, so it is easy to find. */
  current?: boolean;
};

/** "3 × 8–12 reps", "3 × 30–45s". */
export function targetLine(item: PlanItem): string | null {
  if (!item.target) return null;
  const [lo, hi] = item.target;
  const range = lo === hi ? `${lo}` : `${lo}–${hi}`;
  return item.measure === "time" ? `${item.sets.length} × ${range}s` : `${item.sets.length} × ${range} reps`;
}

/** "Last time 60 kg × 8, 8, 7" (what was actually logged). */
export function lastTimeLine(item: PlanItem, unit: WeightUnit): string | null {
  if (!item.last || item.last.sets.length === 0) return null;
  const amounts = item.last.sets.map((s) => (item.measure === "time" ? formatSeconds(s.seconds ?? 0) : String(s.reps ?? 0))).join(", ");
  const top = Math.max(...item.last.sets.map((s) => s.weightKg ?? 0));
  return top > 0 ? `Last time ${formatWeight(top, unit)} × ${amounts}` : `Last time ${amounts}`;
}

// One exercise and its sets, as a ruled table (set, weight, reps, done) like a paper training log: a lane
// line opens it, the name is a condensed heading, and hairlines run between the sets. No card around it.
// The exercise the next set belongs to (live) gets a heavier opening line, so it is easy to find.
export function ExerciseCard({ item, unit, mode, onEditSet, onComplete, onUndo, onAddSet, onRemoveSet, onMenu, records, current = false }: Props) {
  const t = useTheme();
  const editable = mode !== "review";
  const target = targetLine(item);
  const last = lastTimeLine(item, unit);
  const tip = exerciseById(item.exerciseId)?.tip;
  const done = doneCount(item);
  const amountLabel = item.measure === "time" ? "Seconds" : "Reps";
  const subtitle = [target, mode !== "plan" && done > 0 ? `${done} of ${item.sets.length} done` : null].filter(Boolean).join(" · ");

  const edit = (setId: string, patch: Parameters<Props["onEditSet"]>[1]) => {
    const problem = onEditSet(setId, patch);
    if (problem) Alert.alert("Check that set", problem);
    return !problem;
  };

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
          onPress={() => showHowTo(item)}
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

      {(last || item.progressed || item.ladderNote || tip) && (
        <View style={styles.notes}>
          {item.progressed && item.sets[0]?.weightKg != null ? (
            <T variant="small" tone="accent">
              {`Up ${trim(weightStep(unit))} ${unit}: you reached the top of the range on every set last time.`}
            </T>
          ) : null}
          {item.ladderNote ? (
            <T variant="small" tone={item.ladderNote.startsWith("Moved up") ? "accent" : "textMuted"}>
              {item.ladderNote}
            </T>
          ) : null}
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

      <View accessibilityRole="list">
        <View style={styles.row} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <T variant="caption" tone="textMuted" style={styles.colSet}>
            Set
          </T>
          <T variant="caption" tone="textMuted" style={styles.colField} align="center">
            {item.loaded ? unit : ""}
          </T>
          <T variant="caption" tone="textMuted" style={styles.colField} align="center">
            {amountLabel}
          </T>
          <View style={styles.colAction} />
        </View>
        {item.sets.map((s, k) => {
          const isDoneSet = isDone(s);
          const n = k + 1;
          return (
            <View
              key={s.id}
              // A done set sits on mint, so how far along the exercise is shows at a glance.
              style={[styles.row, styles.setRow, isDoneSet ? { backgroundColor: t.color.accentSoft } : { borderTopColor: t.color.border, borderTopWidth: StyleSheet.hairlineWidth }]}
            >
              {/* The set number is a lane number, quiet; only a personal best (PB) is volt. A done set shows in its checkmark. */}
              <T variant="metric" tone={records?.has(s.id) ? "accent" : "textMuted"} numeric style={styles.colSet} accessibilityLabel={records?.has(s.id) ? `Set ${n}, ${RECORD_LABEL[records.get(s.id)!]}` : undefined}>
                {records?.has(s.id) ? "PB" : n}
              </T>
              <View style={styles.colField}>
                {item.loaded ? (
                  <NumberField
                    value={s.weightKg == null ? null : fromKg(s.weightKg, unit)}
                    decimal
                    editable={editable}
                    placeholder="–"
                    accessibilityLabel={`Set ${n} weight in ${unit === "kg" ? "kilograms" : "pounds"}`}
                    onCommit={(v) => edit(s.id, { weightKg: v == null ? null : toKg(v, unit) })}
                  />
                ) : (
                  <T variant="small" tone="textMuted" align="center">
                    Bodyweight
                  </T>
                )}
              </View>
              <View style={styles.colField}>
                <NumberField
                  value={item.measure === "time" ? s.seconds : s.reps}
                  editable={editable}
                  placeholder={item.target ? String(item.target[0]) : "–"}
                  accessibilityLabel={`Set ${n} ${amountLabel.toLowerCase()}`}
                  onCommit={(v) => edit(s.id, item.measure === "time" ? { seconds: v } : { reps: v })}
                />
              </View>
              <View style={styles.colAction}>
                {mode === "live" ? (
                  <Pressable
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: isDoneSet }}
                    accessibilityLabel={`Set ${n} done`}
                    accessibilityHint={isDoneSet ? "Undoes this set" : "Logs this set now"}
                    hitSlop={4}
                    onPress={() => {
                      if (isDoneSet) {
                        Alert.alert("Undo this set?", "It will be removed from your log.", [
                          { text: "Keep", style: "cancel" },
                          { text: "Undo", style: "destructive", onPress: () => onUndo?.(s.id) },
                        ]);
                        return;
                      }
                      const problem = onComplete?.(s.id);
                      if (problem) Alert.alert("Check that set", problem);
                      else haptic.tap();
                    }}
                    style={[styles.check, isDoneSet ? { backgroundColor: t.color.accent } : { borderColor: t.color.borderStrong, borderWidth: 2 }]}
                  >
                    {isDoneSet ? <Icon name="checkmark" size={20} color={t.color.onAccent} /> : null}
                  </Pressable>
                ) : mode === "plan" && item.sets.length > 1 ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Remove set ${n}`}
                    hitSlop={4}
                    onPress={() => onRemoveSet(s.id)}
                    style={({ pressed }) => [styles.check, pressed && { backgroundColor: t.color.surfacePressed }]}
                  >
                    <Icon name="minus.circle" size={22} color={t.color.textMuted} />
                  </Pressable>
                ) : isDoneSet ? (
                  <Icon name="checkmark" size={20} color={t.color.accentText} />
                ) : null}
              </View>
            </View>
          );
        })}
      </View>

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
  row: { flexDirection: "row", alignItems: "center", gap: space.sm },
  setRow: { minHeight: minTouch + 8, borderRadius: radius.field, paddingHorizontal: space.xs, marginHorizontal: -space.xs },
  colSet: { width: 40, textAlign: "left" },
  colField: { flex: 1 },
  colAction: { width: minTouch, alignItems: "center", justifyContent: "center" },
  check: { width: 40, height: 40, borderRadius: radius.pill, alignItems: "center", justifyContent: "center" },
  footer: { flexDirection: "row", gap: space.sm },
  addSet: { flexDirection: "row", alignItems: "center", gap: space.xs, minHeight: minTouch, paddingHorizontal: space.sm, borderRadius: radius.pill },
});
