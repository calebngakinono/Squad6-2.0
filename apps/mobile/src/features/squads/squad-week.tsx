import { andList, dayName } from "@squad-six/shared";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { T } from "@/components/screen-text";
import { firstName, goalLabel } from "@/features/goals/view";
import { useTheme } from "@/theme/theme";
import { layout, radius, size, space } from "@/theme/tokens";
import { together, type SquadWeekRow } from "./today";

const DAYS = ["M", "T", "W", "T", "F", "S", "S"];

type Props = {
  week: readonly SquadWeekRow[];
  /** Today's place in the week: 0 for Monday. */
  today: number;
};

// The squad's week as a table: who trained on which day, and how far each is with the days they set out to train. Today's
// column stands out, so an empty place in it says who the squad is still waiting for.
export function SquadWeek({ week, today }: Props) {
  const { color } = useTheme();
  const { fontScale } = useWindowDimensions();
  // Large words need the room of the days: the name and the count stand above them then.
  const stacked = fontScale > layout.largeText;
  const sum = together(week);
  const day = (i: number) => (i === today ? [{ backgroundColor: color.surface }, stacked && styles.alone] : null);
  return (
    <View style={styles.section}>
      <View style={styles.heading}>
        <T variant="heading" accessibilityRole="header" style={styles.title}>
          This week
        </T>
        {sum ? (
          <T variant="label" tone="textMuted" numeric accessibilityLabel={`Together ${sum.days} of ${sum.goal} days`}>
            {`${sum.days} of ${sum.goal} days`}
          </T>
        ) : null}
      </View>
      <View>
        <View style={styles.row} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {stacked ? null : <View style={styles.name} />}
          <View style={styles.days}>
            {DAYS.map((letter, i) => (
              <View key={i} style={[styles.day, styles.letter, i === today && styles.first, day(i)]}>
                <T variant="caption" tone={i === today ? "accent" : "textMuted"} maxFontSizeMultiplier={1.5}>
                  {letter}
                </T>
              </View>
            ))}
          </View>
          {stacked ? null : <View style={styles.count} />}
        </View>
        {week.map((row, n) => {
          const name = row.mine ? "You" : row.name?.trim() || "Athlete";
          const reached = row.goal !== null && row.days >= row.goal;
          const trained = row.marks.flatMap((mark, i) => (mark === "done" ? [i === today ? "today" : dayName(i + 1)] : []));
          const words = (
            <>
              <T variant="label" tone={row.mine ? "accent" : "text"} numberOfLines={1} style={stacked ? styles.title : styles.name}>
                {row.mine ? name : firstName(row.name)}
              </T>
              {stacked ? <Count row={row} reached={reached} /> : null}
            </>
          );
          return (
            <View
              key={row.id}
              accessible
              accessibilityLabel={[name, goalLabel(row.days, row.goal), trained.length > 0 && `trained ${andList(trained)}`, reached && "goal reached"].filter(Boolean).join(", ")}
            >
              {stacked ? <View style={styles.above}>{words}</View> : null}
              <View style={styles.row}>
                {stacked ? null : words}
                <View style={styles.days}>
                  {row.marks.map((mark, i) => (
                    <View key={i} style={[styles.day, i === today && n === week.length - 1 && styles.last, day(i)]}>
                      {mark === "done" ? <View style={[styles.done, { backgroundColor: color.accent }]} /> : mark === "past" ? <View style={[styles.none, { backgroundColor: color.borderStrong }]} /> : null}
                    </View>
                  ))}
                </View>
                {stacked ? null : <Count row={row} reached={reached} />}
              </View>
            </View>
          );
        })}
      </View>
      {week.some((row) => row.partly) ? (
        <T variant="small" tone="textMuted">
          Days from before someone joined count too. The squad doesn’t see which ones.
        </T>
      ) : null}
    </View>
  );
}

const Count = ({ row, reached }: { row: SquadWeekRow; reached: boolean }) => (
  <T variant="label" tone={reached ? "accent" : "textMuted"} numeric style={styles.count}>
    {row.goal === null ? String(row.days) : `${row.days} of ${row.goal}`}
  </T>
);

const styles = StyleSheet.create({
  section: { gap: space.sm },
  heading: { flexDirection: "row", alignItems: "baseline", gap: space.md, paddingTop: space.sm },
  title: { flex: 1 },
  row: { flexDirection: "row", alignItems: "center", gap: space.sm },
  above: { flexDirection: "row", alignItems: "baseline", gap: space.md, paddingTop: space.sm },
  name: { width: 72 },
  days: { flex: 1, flexDirection: "row" },
  day: { flex: 1, height: size.controlCompact, alignItems: "center", justifyContent: "center" },
  letter: { height: size.leading },
  first: { borderTopLeftRadius: radius.field, borderTopRightRadius: radius.field, borderCurve: "continuous" },
  alone: { borderRadius: radius.field, borderCurve: "continuous" },
  last: { borderBottomLeftRadius: radius.field, borderBottomRightRadius: radius.field, borderCurve: "continuous" },
  done: { width: 18, height: 18, borderRadius: radius.pill },
  none: { width: 5, height: 5, borderRadius: radius.pill },
  count: { minWidth: 48, textAlign: "right" },
});
