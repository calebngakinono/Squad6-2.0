import { Pressable, StyleSheet, View } from "react-native";
import { Icon } from "@/components/icon";
import { T } from "@/components/screen-text";
import { haptic } from "@/lib/haptics";
import { useTheme } from "@/theme/theme";
import { borderWidth, radius, size, space, state } from "@/theme/tokens";
import { setLine } from "../lines";
import { isDone, type PlanItem } from "../plan";
import { RECORD_LABEL, type RecordKind } from "../records";
import type { WeightUnit } from "../units";

type Props = {
  item: PlanItem;
  unit: WeightUnit;
  /** The set whose numbers are on screen. */
  shown: string;
  records: ReadonlyMap<string, RecordKind>;
  onPick: (setId: string) => void;
  onAdd: () => void;
};

// The sets of the exercise on screen, side by side: what was logged, the one on screen, and what is planned. A tap shows
// that set, also to correct one that is logged already. The last one adds a set.
export function SetChips({ item, unit, shown, records, onPick, onAdd }: Props) {
  const t = useTheme();
  return (
    <View style={styles.row}>
      {item.sets.map((s, i) => {
        const done = isDone(s);
        const record = records.get(s.id);
        const line = setLine(item, s, unit);
        return (
          <Pressable
            key={s.id}
            accessibilityRole="button"
            accessibilityState={{ selected: s.id === shown }}
            accessibilityLabel={[`Set ${i + 1}`, line.spoken, done ? "logged" : "planned", record && RECORD_LABEL[record]].filter(Boolean).join(", ")}
            accessibilityHint={done ? "Shows it, to correct it or take it back" : "Shows its numbers"}
            onPress={() => {
              haptic.select();
              onPick(s.id);
            }}
            style={({ pressed }) => [
              styles.chip,
              { backgroundColor: done ? t.color.accentSoft : t.color.surface, borderColor: s.id === shown ? t.color.accentText : "transparent" },
              pressed && styles.pressed,
            ]}
          >
            <View style={styles.top}>
              {record ? (
                <T variant="caption" tone="achievement" maxFontSizeMultiplier={1.2}>
                  Best
                </T>
              ) : (
                <>
                  {done ? <Icon name="checkmark" size={11} color={t.color.accentText} /> : null}
                  <T variant="caption" tone={done ? "accent" : "textMuted"} numeric maxFontSizeMultiplier={1.2}>
                    {i + 1}
                  </T>
                </>
              )}
            </View>
            <T variant="metric" tone={done || s.id === shown ? "text" : "textMuted"} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6} maxFontSizeMultiplier={1.2} style={styles.line}>
              {line.text}
            </T>
          </Pressable>
        );
      })}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Add a set of ${item.name}`}
        onPress={() => {
          haptic.select();
          onAdd();
        }}
        style={({ pressed }) => [styles.chip, styles.add, { borderColor: t.color.border }, pressed && styles.pressed]}
      >
        <Icon name="plus" size={size.icon.detail} color={t.color.textMuted} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", flexWrap: "wrap", gap: space.xs + space.xxs },
  chip: {
    flexGrow: 1,
    flexBasis: 50,
    // One set across the whole width would look like a field.
    maxWidth: 148,
    minHeight: size.control,
    paddingHorizontal: space.xs,
    paddingVertical: space.xs,
    borderRadius: radius.field,
    borderCurve: "continuous",
    borderWidth: borderWidth.thick,
    alignItems: "center",
    justifyContent: "center",
  },
  add: { flexGrow: 0, borderWidth: borderWidth.thin, borderStyle: "dashed" },
  top: { flexDirection: "row", alignItems: "center", gap: space.xxs, minHeight: 16 },
  line: { fontSize: 19, lineHeight: 23, textAlign: "center" },
  pressed: { opacity: state.pressedOpacity },
});
