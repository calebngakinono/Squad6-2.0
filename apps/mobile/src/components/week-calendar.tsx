import { addDays } from "@squad-six/shared";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { Land } from "@/components/enter";
import { Icon } from "@/components/icon";
import { T } from "@/components/screen-text";
import { useTheme } from "@/theme/theme";
import { borderWidth, layout, radius, size, space } from "@/theme/tokens";

const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

type Props = {
  monday: string;
  today: string;
  completed: readonly string[];
  /** The day a workout has only just added: its check lands. */
  landed?: string | null;
};

// Dates are informational, never seven tiny buttons. The parent owns navigation.
export function WeekCalendar({ monday, today, completed, landed }: Props) {
  const { color } = useTheme();
  const { width, fontScale } = useWindowDimensions();
  const compact = width < 350 || fontScale > layout.largeText;
  return (
    <View style={styles.week}>
      {days.map((name, i) => {
        const iso = addDays(monday, i);
        const current = iso === today;
        const checked = completed.includes(iso);
        const day = Number(iso.slice(-2));
        return (
          <View key={iso} accessible accessibilityLabel={`${name} ${day}${current ? ", today" : ""}${checked ? ", trained" : ""}`} style={styles.column}>
            <T variant="caption" tone={current ? "accent" : "textMuted"} maxFontSizeMultiplier={1.3}>
              {current && !compact ? "Today" : fontScale > 1.6 ? name.slice(0, 2) : name}
            </T>
            <View style={[styles.date, { borderColor: current ? color.accentText : "transparent" }]}>
              {checked ? <Land now={iso === landed} style={[styles.fill, { backgroundColor: color.accentSoft }]} /> : null}
              <T numeric variant="button" maxFontSizeMultiplier={1.25} tone={checked || current ? "accent" : "text"}>{day}</T>
              {checked ? <Land now={iso === landed} style={[styles.check, { backgroundColor: color.accent, borderColor: color.background }]}>
                <Icon name="checkmark" color={color.onAccent} size={12} />
              </Land> : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  week: { flexDirection: "row", justifyContent: "space-between", paddingBottom: space.xs },
  column: { alignItems: "center", gap: space.sm, flex: 1 },
  date: { width: size.controlCompact, maxWidth: "100%", minHeight: size.controlCompact, borderRadius: radius.pill, borderWidth: borderWidth.thick, alignItems: "center", justifyContent: "center" },
  fill: { position: "absolute", inset: 0, borderRadius: radius.pill },
  check: { position: "absolute", bottom: -6, right: -5, borderRadius: radius.pill, borderWidth: borderWidth.thick, padding: 2 },
});
