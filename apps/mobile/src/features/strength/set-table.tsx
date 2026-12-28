import { useRef } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Icon } from "@/components/icon";
import { T } from "@/components/screen-text";
import { useTheme } from "@/theme/theme";
import { minTouch, radius, space, state } from "@/theme/tokens";
import { NumberField } from "./number-field";
import { setsFollowing, type PlanItem, type SetPatch } from "./plan";
import { fromKg, toKg, type WeightUnit } from "./units";

type Props = {
  item: PlanItem;
  unit: WeightUnit;
  onEditSet: (setId: string, patch: SetPatch) => void;
  onRemoveSet: (setId: string) => void;
};

// The sets of one exercise before it is done, as a table like a paper training log. Every number can be changed.
export function SetTable({ item, unit, onEditSet, onRemoveSet }: Props) {
  const t = useTheme();
  const amountLabel = item.measure === "time" ? "Seconds" : "Reps";
  // The sets that take the weight being typed too.
  const follow = useRef<string[]>([]);
  return (
    <View accessibilityRole="list">
      <View style={styles.row} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <T variant="caption" tone="textMuted" style={styles.number}>
          Set
        </T>
        <T variant="caption" tone="textMuted" style={styles.field} align="center">
          {item.loaded ? unit : ""}
        </T>
        <T variant="caption" tone="textMuted" style={styles.field} align="center">
          {amountLabel}
        </T>
        <View style={styles.remove} />
      </View>
      {item.sets.map((s, k) => {
        const n = k + 1;
        return (
          <View key={s.id} style={[styles.row, styles.set, { borderTopColor: t.color.border }]}>
            <T variant="metric" tone="textMuted" numeric style={styles.number}>
              {n}
            </T>
            <View style={styles.field}>
              {item.loaded ? (
                <NumberField
                  value={s.weightKg == null ? null : fromKg(s.weightKg, unit)}
                  decimal
                  placeholder="–"
                  accessibilityLabel={`Set ${n} weight in ${unit === "kg" ? "kilograms" : "pounds"}`}
                  onStart={() => {
                    follow.current = setsFollowing(item, s.id);
                  }}
                  onChange={(v) => onEditSet(s.id, { weightKg: v == null ? null : toKg(v, unit), follow: follow.current })}
                />
              ) : (
                <T variant="small" tone="textMuted" align="center">
                  Bodyweight
                </T>
              )}
            </View>
            <View style={styles.field}>
              <NumberField
                value={item.measure === "time" ? s.seconds : s.reps}
                placeholder={item.target ? String(item.target[0]) : "–"}
                accessibilityLabel={`Set ${n} ${amountLabel.toLowerCase()}`}
                onChange={(v) => onEditSet(s.id, item.measure === "time" ? { seconds: v } : { reps: v })}
              />
            </View>
            <View style={styles.remove}>
              {item.sets.length > 1 ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Remove set ${n}`}
                  onPress={() => onRemoveSet(s.id)}
                  style={({ pressed }) => [styles.minus, pressed && { opacity: state.pressedOpacity }]}
                >
                  <Icon name="minus.circle" size={22} color={t.color.textMuted} />
                </Pressable>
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
  set: { minHeight: minTouch + 8, borderTopWidth: StyleSheet.hairlineWidth },
  number: { width: 40 },
  field: { flex: 1 },
  remove: { width: minTouch, alignItems: "center" },
  minus: { width: minTouch, height: minTouch, borderRadius: radius.pill, alignItems: "center", justifyContent: "center" },
});
