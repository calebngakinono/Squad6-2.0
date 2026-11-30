import { nextMilestone, weeksReached, type Progress } from "@squad-six/shared";
import { router } from "expo-router";
import { View } from "react-native";
import { MetricTile, TileGrid } from "@/components/metric-tile";
import { SectionHeader } from "@/components/section-header";
import { WeekBars } from "@/components/week-bars";
import { formatPoints } from "@/features/standings/view";
import { layout } from "@/theme/tokens";

type Props = { progress: Progress; season: number };

// The person's own season as tiles, squad or no squad: points, every workout they finished, their goal
// streak, the next milestone, and the last 12 weeks as a bar chart. Counts only; nothing here earns points.
export function SeasonCard({ progress: p, season }: Props) {
  const reached = weeksReached(p);
  const next = nextMilestone(p);
  const weeksWord = (n: number) => (n === 1 ? "week" : "weeks");

  return (
    <View style={{ gap: layout.headingGap }}>
      <SectionHeader title={`Your ${season} season`} />
      <TileGrid>
        <MetricTile icon="star.fill" title="Points" caption="This season" value={formatPoints(p.season_points)} source="Squad Six scoring" onPress={() => router.navigate("/standings")} accessibilityHint="Opens the standings" />
        <MetricTile icon="figure.run" title="Workouts" caption="This season" value={String(p.season_workouts)} source="Verified or not" onPress={() => router.navigate("/me")} accessibilityHint="Opens your workouts" />
        {p.weekly_goal !== null ? (
          <MetricTile icon="flame.fill" title="Goal streak" caption="Weeks in a row" value={String(p.goal_streak)} unit={weeksWord(p.goal_streak)} source={`Best: ${p.best_streak} ${weeksWord(p.best_streak)}`} />
        ) : (
          <MetricTile icon="flame" title="Goal streak" caption="No weekly goal yet" value="–" source="Set one in Settings" onPress={() => router.push("/settings")} />
        )}
        <MetricTile
          icon="flag.checkered"
          title="Next up"
          caption={next ? next.label : "All milestones reached"}
          value={next ? String(next.remaining) : String(p.all_time_workouts)}
          unit={next ? "to go" : "workouts"}
          source={p.all_time_workouts === 0 ? "Your first workout starts it" : `${p.all_time_workouts} workouts all time`}
        />
        <MetricTile
          wide
          icon="chart.bar.fill"
          title="Last 12 weeks"
          caption={p.weekly_goal !== null ? `Goal reached in ${reached} of ${p.weeks.length} weeks` : "Days trained each week"}
          value={String(p.weeks[p.weeks.length - 1]?.days ?? 0)}
          unit={(p.weeks[p.weeks.length - 1]?.days ?? 0) === 1 ? "day this week" : "days this week"}
        >
          <WeekBars weeks={p.weeks} goal={p.weekly_goal} />
        </MetricTile>
      </TileGrid>
    </View>
  );
}
