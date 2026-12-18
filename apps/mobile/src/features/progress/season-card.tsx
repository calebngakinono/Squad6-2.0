import { nextMilestone, weeksReached, type Progress } from "@squad-six/shared";
import { router } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";
import { useCountUp } from "@/components/count-up";
import { ListGroup } from "@/components/list-group";
import { ListRow } from "@/components/list-row";
import { T } from "@/components/screen-text";
import { SectionHeader } from "@/components/section-header";
import { WeekBars } from "@/components/week-bars";
import { compactNumber, formatPoints } from "@/features/standings/view";
import { useTheme } from "@/theme/theme";
import { layout, space } from "@/theme/tokens";

type Props = { progress: Progress; season: string };

// The person's own season, squad or no squad, as a results sheet: season points as the one big figure,
// then ruled lanes for workouts, goal streak and the next milestone, then the last 12 weeks as a bar
// chart. Counts only; nothing here earns points. Every figure says where it came from.
export function SeasonCard({ progress: p, season }: Props) {
  const t = useTheme();
  const reached = weeksReached(p);
  const next = nextMilestone(p);
  const weeksWord = (n: number) => (n === 1 ? "week" : "weeks");
  const points = useCountUp(compactNumber(p.season_points));
  const daysNow = p.weeks[p.weeks.length - 1]?.days ?? 0;

  return (
    <View style={{ gap: layout.headingGap }}>
      <SectionHeader title={`Your ${season}`} />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${formatPoints(p.season_points)} points this season, Squad Six scoring`}
        accessibilityHint="Opens the standings"
        onPress={() => router.navigate("/standings")}
        style={({ pressed }) => [styles.points, { borderTopColor: t.color.borderStrong }, pressed && { backgroundColor: t.color.surfacePressed }]}
      >
        <T variant="timer" tone="accent" numeric numberOfLines={1} adjustsFontSizeToFit>
          {points}
        </T>
        <T variant="heading" tone="textMuted">
          Season points
        </T>
        <T variant="caption" tone="textMuted">
          Squad Six scoring
        </T>
      </Pressable>
      <ListGroup>
        <ListRow title="Workouts" subtitle="This season, verified or not" value={String(p.season_workouts)} figure />
        <ListRow title="Lifetime points" subtitle="Every season so far. Never resets" value={formatPoints(p.lifetime_points)} figure />
        {p.weekly_goal !== null ? (
          <ListRow
            title="Goal streak"
            subtitle={`Best: ${p.best_streak} ${weeksWord(p.best_streak)}`}
            value={`${p.goal_streak} ${weeksWord(p.goal_streak)}`}
            figure
          />
        ) : (
          <ListRow title="Goal streak" subtitle="No weekly goal yet. Set one in Settings" onPress={() => router.push("/settings")} />
        )}
        <ListRow
          title={next ? next.label : "All milestones reached"}
          subtitle={p.all_time_workouts === 0 ? "Your first workout starts it" : `${p.all_time_workouts} workouts all time`}
          value={next ? `${next.remaining} to go` : `${p.all_time_workouts} workouts`}
          figure
        />
      </ListGroup>
      <View style={styles.weeks}>
        <T variant="heading">Last 12 weeks</T>
        <T variant="small" tone="textMuted" numeric>
          {p.weekly_goal !== null
            ? `Goal reached in ${reached} of ${p.weeks.length} weeks. ${daysNow} ${daysNow === 1 ? "day" : "days"} this week.`
            : `Days trained each week. ${daysNow} ${daysNow === 1 ? "day" : "days"} this week.`}
        </T>
        <WeekBars weeks={p.weeks} goal={p.weekly_goal} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  points: { paddingTop: space.xs, paddingBottom: space.sm, gap: space.xxs },
  weeks: { gap: space.sm },
});
