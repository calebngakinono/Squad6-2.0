import type { WeekGoalRow } from "@squad-six/shared";
import { StyleSheet, View } from "react-native";
import Animated, { FadeInLeft } from "react-native-reanimated";
import { Avatar } from "@/components/avatar";
import { T } from "@/components/screen-text";
import { goalLabel, SQUAD_SIZE } from "@/features/goals/view";
import { useTheme } from "@/theme/theme";
import { radius, size, space } from "@/theme/tokens";

// The squad's week as lanes, like a track: one lane per member, numbered, with a segment for each day of
// their weekly goal. Segments fill for days trained (volt for you, plain for teammates), so it shows
// how many days, never which days. Seats nobody has taken yet show as open lanes. Goal, days and names
// come straight from loadWeekGoals; nothing is made up to fill a lane.
export function SquadLanes({ week, avatars }: { week: WeekGoalRow[]; avatars: Record<string, string | null | undefined> }) {
  const t = useTheme();
  const open = Math.max(0, SQUAD_SIZE - week.length);
  return (
    <View style={[styles.lanes, { borderColor: t.color.borderStrong }]}>
      {week.map((m, i) => {
        const name = m.is_me ? "You" : (m.display_name ?? "Teammate");
        const goal = m.weekly_goal;
        const reached = goal !== null && m.days_this_week >= goal;
        const label = goalLabel(m.days_this_week, goal);
        const tone = m.is_me ? "accent" : "text";
        return (
          <View
            key={m.user_id}
            style={[styles.lane, i < week.length + open - 1 && { borderBottomColor: t.color.border, borderBottomWidth: StyleSheet.hairlineWidth }, m.is_me && { backgroundColor: t.color.accentSoft }]}
            accessible
            accessibilityLabel={`Lane ${i + 1}, ${name}, ${label} this week${reached ? ", goal reached" : ""}${goal === null ? ", no goal set" : ""}`}
          >
            <T variant="display" tone={m.is_me ? "accent" : "textMuted"} numeric style={styles.number} maxFontSizeMultiplier={1.2}>
              {String(i + 1)}
            </T>
            <Avatar name={m.display_name} path={avatars[m.user_id] ?? null} size={40} tone={m.is_me ? "accent" : "raised"} reportable={!m.is_me} />
            <View style={styles.body}>
              <T variant="label" tone={tone} numberOfLines={1}>
                {name}
              </T>
              {goal !== null ? (
                <View style={styles.segments}>
                  {Array.from({ length: Math.min(goal, 7) }, (_, d) => (
                    <View key={d} style={[styles.segment, { backgroundColor: t.color.track }]}>
                      {d < m.days_this_week ? (
                        <Animated.View
                          entering={FadeInLeft.delay(200 + i * 90 + d * 70).duration(260)}
                          style={[StyleSheet.absoluteFill, styles.fill, { backgroundColor: m.is_me ? t.color.accentText : t.color.text }]}
                        />
                      ) : null}
                    </View>
                  ))}
                </View>
              ) : null}
              <T variant="caption" tone={reached ? "accent" : "textMuted"} numeric>
                {reached ? "Goal reached" : goal === null ? `${label}, no goal set` : label}
              </T>
            </View>
          </View>
        );
      })}
      {Array.from({ length: open }, (_, k) => {
        const n = week.length + k + 1;
        return (
          <View
            key={`open-${n}`}
            style={[styles.lane, n < SQUAD_SIZE && { borderBottomColor: t.color.border, borderBottomWidth: StyleSheet.hairlineWidth }]}
            accessible
            accessibilityLabel={`Lane ${n}, open`}
          >
            <T variant="display" tone="textMuted" numeric style={[styles.number, styles.dim]} maxFontSizeMultiplier={1.2}>
              {String(n)}
            </T>
            <T variant="label" tone="textMuted">
              Open lane
            </T>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  lanes: { borderTopWidth: 2, borderBottomWidth: 2, marginHorizontal: -space.sm },
  lane: { flexDirection: "row", alignItems: "center", gap: space.md, minHeight: size.row + space.md, paddingHorizontal: space.sm, paddingVertical: space.sm },
  number: { minWidth: 28, textAlign: "center" },
  dim: { opacity: 0.6 },
  body: { flex: 1, gap: space.xxs },
  segments: { flexDirection: "row", gap: 3 },
  segment: { flex: 1, height: 8, borderRadius: radius.pill, overflow: "hidden" },
  fill: { borderRadius: radius.pill },
});
