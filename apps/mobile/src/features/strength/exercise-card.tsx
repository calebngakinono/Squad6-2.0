import { joinParts } from "@squad-six/shared";
import { Pressable, StyleSheet, View } from "react-native";
import { Icon } from "@/components/icon";
import { T } from "@/components/screen-text";
import { useTheme } from "@/theme/theme";
import { minTouch, radius, space } from "@/theme/tokens";
import { showHowTo } from "./actions";
import { targetLine } from "./lines";
import type { PlanItem } from "./plan";
import { RECORD_LABEL, type RecordKind } from "./records";
import { SetTable } from "./set-table";
import type { WeightUnit } from "./units";
import { videoFor } from "./videos";

type Props = { item: PlanItem; unit: WeightUnit; records: ReadonlyMap<string, RecordKind> };

// One exercise of a finished workout: its name, what it set out to be, and its sets as they were logged.
export function ExerciseCard({ item, unit, records }: Props) {
  const t = useTheme();
  const target = joinParts(targetLine(item));
  const [record] = records.values();
  return (
    <View style={[styles.block, { backgroundColor: t.color.surface }]}>
      <View style={styles.head}>
        <View style={styles.headText}>
          <T variant="headline" accessibilityRole="header">
            {item.name}
          </T>
          {target ? (
            <T variant="small" tone="textMuted">
              {target}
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
      </View>
      <SetTable item={item} unit={unit} mode="review" records={records} />
    </View>
  );
}

const styles = StyleSheet.create({
  block: { borderRadius: radius.card, borderCurve: "continuous", padding: space.md, gap: space.sm },
  head: { flexDirection: "row", alignItems: "flex-start", gap: space.sm },
  headText: { flex: 1, gap: space.xxs },
  menu: { width: minTouch - 8, height: minTouch - 8, borderRadius: radius.pill, alignItems: "center", justifyContent: "center", marginTop: -space.xs, marginRight: -space.sm },
});
