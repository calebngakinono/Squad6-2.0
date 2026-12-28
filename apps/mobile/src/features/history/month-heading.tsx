import { joinParts, type Period } from "@squad-six/shared";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { T } from "@/components/screen-text";
import { useTheme } from "@/theme/theme";
import { layout, space } from "@/theme/tokens";
import { minutesText, monthWeeks } from "./log";

type Props = { month: Period; today: string; workouts: number; minutes: number; trained: readonly string[] };

const DOT = 8;
const GAP = 3;

// A month in the training log: what it came to, and at a glance on which days. The days stand in weeks from Monday; the
// words say how many there were, so the dots stay out of a screen reader's way.
export function MonthHeading({ month, today, workouts, minutes, trained }: Props) {
  const { color } = useTheme();
  const { fontScale } = useWindowDimensions();
  return (
    <View style={styles.row}>
      <View style={styles.words}>
        <T variant="heading" accessibilityRole="header">
          {month.name}
        </T>
        <T variant="small" tone="textMuted">
          {joinParts(`${workouts} ${workouts === 1 ? "workout" : "workouts"}`, minutes > 0 && minutesText(minutes))}
        </T>
      </View>
      {fontScale > layout.largeText ? null : (
        <View style={styles.weeks} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {monthWeeks(month).map((week, i) => (
            <View key={i} style={styles.week}>
              {week.map((day, k) => (
                <View
                  key={k}
                  style={[
                    styles.day,
                    day !== null && { backgroundColor: trained.includes(day) ? color.accentText : color.track },
                    // Still to come.
                    day !== null && day > today && styles.ahead,
                  ]}
                />
              ))}
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "flex-end", gap: space.md, paddingTop: space.lg, paddingBottom: space.sm },
  words: { flex: 1, gap: space.xxs },
  weeks: { gap: GAP, paddingBottom: space.xs },
  week: { flexDirection: "row", gap: GAP },
  day: { width: DOT, height: DOT, borderRadius: DOT / 3 },
  ahead: { opacity: 0.4 },
});
