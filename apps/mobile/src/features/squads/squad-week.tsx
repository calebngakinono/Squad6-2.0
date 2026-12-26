import { andList, dayName, planLines, type WeekPlan } from "@squad-six/shared";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { T } from "@/components/screen-text";
import { firstName, goalLabel } from "@/features/goals/view";
import { useTheme } from "@/theme/theme";
import { layout, radius, size, space } from "@/theme/tokens";
import { DaySign, PlanKey } from "./commitments";
import { together, type SquadWeekRow } from "./today";

const DAYS = [1, 2, 3, 4, 5, 6, 7];

type Props = {
  week: readonly SquadWeekRow[];
  /** Today's place in the week: 0 for Monday. */
  today: number;
  /** The days they have agreed on, if they have. */
  plan: WeekPlan | null;
};

// The squad's week as a table: what was planned, who trained on which day, and how far each is with the days they set out to
// train. An outline is a planned day and a full disc a done one. Today's column stands out, so an empty place in it says who the
// squad is still waiting for.
export function SquadWeek({ week, today, plan }: Props) {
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
            {DAYS.map((d, i) => (
              <View key={d} style={[styles.day, styles.letter, i === today && styles.first, day(i)]}>
                <T variant="caption" tone={i === today ? "accent" : "textMuted"} maxFontSizeMultiplier={1.5}>
                  {dayName(d)[0]}
                </T>
              </View>
            ))}
          </View>
          {stacked ? null : <View style={styles.count} />}
        </View>
        {plan?.some(Boolean) ? (
          <View accessible accessibilityLabel={["Plan", ...planLines(plan).map((line) => line.text)].join(". ")}>
            {stacked ? (
              <View style={styles.above}>
                <Planned />
              </View>
            ) : null}
            <View style={styles.row}>
              {stacked ? null : <Planned />}
              <View style={styles.days}>
                {plan.map((kind, i) => (
                  <View key={i} style={[styles.day, day(i)]}>
                    {kind ? <DaySign kind={kind} size={size.icon.navigation} /> : null}
                  </View>
                ))}
              </View>
              {stacked ? null : <View style={styles.count} />}
            </View>
          </View>
        ) : null}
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
      {plan ? <PlanKey plan={plan} /> : null}
      {week.some((row) => row.partly) ? (
        <T variant="small" tone="textMuted">
          Days from before someone joined count too. The squad doesn’t see which ones.
        </T>
      ) : null}
    </View>
  );
}

const Planned = () => (
  <T variant="label" tone="textMuted" style={styles.name}>
    Plan
  </T>
);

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
