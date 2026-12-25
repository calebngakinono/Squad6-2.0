import type { WeekGoalRow } from "@squad-six/shared";
import { StyleSheet, View } from "react-native";
import Animated, { FadeInLeft } from "react-native-reanimated";
import { Avatar } from "@/components/avatar";
import { NameMarks, useNameMarkLabels } from "@/components/name-marks";
import { T } from "@/components/screen-text";
import { goalLabel, SQUAD_SIZE } from "@/features/goals/view";
import { useTheme } from "@/theme/theme";
import { radius, size, space } from "@/theme/tokens";

// The squad's week as lanes, like a track: one lane per member, with a segment for each day of
// their weekly goal. No lane numbers: the order is "you first, then the squad", not a ranking, and
// numbers read as places (Standings ranks; 2026-12-10). Segments fill for days trained (teal for you,
// plain for teammates), so it shows how many days, never which days. Seats nobody has taken yet
// show as open seats. Goal, days and names
// come straight from loadWeekGoals; nothing is made up to fill a lane.
export function SquadLanes({ week, avatars }: { week: WeekGoalRow[]; avatars: Record<string, string | null | undefined> }) {
  const t = useTheme();
  const open = Math.max(0, SQUAD_SIZE - week.length);
  const marks = useNameMarkLabels(week.map((m) => m.user_id));
  return (
    <View style={[styles.lanes, { backgroundColor: t.color.surface }]}>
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
            accessibilityLabel={`${name}${marks[m.user_id] ? `, ${marks[m.user_id]}` : ""}, ${label} this week${reached ? ", goal reached" : ""}${goal === null ? ", no goal set" : ""}`}
          >
            <Avatar name={m.display_name} path={avatars[m.user_id] ?? null} size={36} tone={m.is_me ? "accent" : "raised"} reportable={!m.is_me} />
            <View style={styles.body}>
              <View style={styles.nameRow}>
                <T variant="label" tone={tone} numberOfLines={1} style={styles.name}>
                  {name}
                </T>
                <NameMarks userId={m.user_id} size={13} />
                <T variant="small" tone={reached ? "accent" : "textMuted"} numeric style={styles.days}>
                  {reached ? "Goal reached" : goal === null ? `${label}, no goal` : label}
                </T>
              </View>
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
            accessibilityLabel="Open seat"
          >
            <View style={[styles.openSeat, { borderColor: t.color.borderStrong }]} />
            <T variant="label" tone="textMuted">
              Open seat
            </T>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  lanes: { borderRadius: radius.card, borderCurve: "continuous", overflow: "hidden" },
  lane: { flexDirection: "row", alignItems: "center", gap: space.md, minHeight: size.row, paddingHorizontal: space.sm, paddingVertical: space.sm },
  openSeat: { width: 36, height: 36, borderRadius: radius.pill, borderWidth: 1.5, borderStyle: "dashed" },
  body: { flex: 1, gap: space.xs },
  nameRow: { flexDirection: "row", alignItems: "center", gap: space.sm },
  name: { flexShrink: 1 },
  days: { flexGrow: 1, textAlign: "right" },
  segments: { flexDirection: "row", gap: 3 },
  segment: { flex: 1, height: 8, borderRadius: radius.pill, overflow: "hidden" },
  fill: { borderRadius: radius.pill },
});
