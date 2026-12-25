import { useRef } from "react";
import { Alert, Pressable, StyleSheet, View } from "react-native";
import { Icon } from "@/components/icon";
import { T } from "@/components/screen-text";
import { haptic } from "@/lib/haptics";
import { useTheme } from "@/theme/theme";
import { minTouch, radius, space } from "@/theme/tokens";
import { NumberField } from "./number-field";
import { isDone, setsFollowing, type PlanItem, type SetPatch } from "./plan";
import { RECORD_LABEL, type RecordKind } from "./records";
import { fromKg, toKg, type WeightUnit } from "./units";

export type SetTableProps = {
  item: PlanItem;
  unit: WeightUnit;
  /** plan: before starting (edit numbers, no Done). live: during the workout. review: after the finish (read-only). */
  mode: "plan" | "live" | "review";
  /** Saves a number; says what is wrong with it, or null. */
  onEditSet?: (setId: string, patch: SetPatch) => string | null;
  onComplete?: (setId: string) => string | null;
  onUndo?: (setId: string) => void;
  onRemoveSet?: (setId: string) => void;
  /** Done sets that set a personal best (live and review). */
  records?: ReadonlyMap<string, RecordKind>;
};

// The sets of one exercise as a table, like a paper training log: set, weight, reps, and what can be done with the set.
export function SetTable({ item, unit, mode, onEditSet, onComplete, onUndo, onRemoveSet, records }: SetTableProps) {
  const t = useTheme();
  const editable = mode !== "review";
  const amountLabel = item.measure === "time" ? "Seconds" : "Reps";
  // The sets that take the weight being typed too.
  const follow = useRef<string[]>([]);
  const edit = (setId: string, patch: SetPatch) => {
    const problem = onEditSet?.(setId, patch);
    if (problem) Alert.alert("Check that set", problem);
    return !problem;
  };
  return (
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
            {/* The set number is quiet; only a personal best (PB) is mint. A done set shows in its checkmark. */}
            <T variant="metric" tone={records?.has(s.id) ? "accent" : "textMuted"} numeric style={styles.colSet} accessibilityLabel={records?.has(s.id) ? `Set ${n}, ${RECORD_LABEL[records.get(s.id)!]}` : undefined}>
              {records?.has(s.id) ? "PB" : n}
            </T>
            <View style={styles.colField}>
              {item.loaded ? (
                <NumberField
                  value={s.weightKg == null ? null : fromKg(s.weightKg, unit)}
                  decimal
                  instant={!isDoneSet}
                  editable={editable}
                  placeholder="–"
                  accessibilityLabel={`Set ${n} weight in ${unit === "kg" ? "kilograms" : "pounds"}`}
                  onStart={() => {
                    follow.current = setsFollowing(item, s.id);
                  }}
                  onCommit={(v) => edit(s.id, { weightKg: v == null ? null : toKg(v, unit), follow: follow.current })}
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
                instant={!isDoneSet}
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
                  onPress={() => onRemoveSet?.(s.id)}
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
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: space.sm },
  setRow: { minHeight: minTouch + 8, borderRadius: radius.field, paddingHorizontal: space.xs, marginHorizontal: -space.xs },
  colSet: { width: 40, textAlign: "left" },
  colField: { flex: 1 },
  colAction: { width: minTouch, alignItems: "center", justifyContent: "center" },
  check: { width: 40, height: 40, borderRadius: radius.pill, alignItems: "center", justifyContent: "center" },
});
