import type { Period } from "@squad-six/shared";
import { StyleSheet, View, type LayoutChangeEvent } from "react-native";
import { Facts } from "@/components/facts";
import { T } from "@/components/screen-text";
import { SeasonScene } from "@/components/season-scene";
import { formatPoints } from "@/features/standings/view";
import { type } from "@/theme/tokens";

type Props = {
  season: Period;
  /** How tall its picture is. */
  tall: number;
  /** Null until it is known. */
  workouts: number | null;
  /** As the server counts them. Null when there were none to earn yet, or until they are known. */
  points: number | null;
  /** How far down the screen's header lies over it, for the season that opens the screen. */
  header?: number;
  onWords?: (event: LayoutChangeEvent) => void;
};

// Where a season begins in the training log: its print, its name, and what it came to.
export function SeasonOpening({ season, tall, workouts, points, header, onWords }: Props) {
  const facts = [
    ...(workouts === null ? [] : [{ value: formatPoints(workouts), label: workouts === 1 ? "workout" : "workouts" }]),
    ...(points === null ? [] : [{ value: formatPoints(points), label: points === 1 ? "point" : "points" }]),
  ];
  return (
    <SeasonScene season={season.id} tall={tall} header={header} onWords={onWords}>
      <T variant={header ? "workoutTitle" : "workoutCompact"} accessibilityRole="header">
        {season.name}
      </T>
      <View style={styles.facts}>
        <Facts facts={facts} />
      </View>
    </SeasonScene>
  );
}

const styles = StyleSheet.create({
  // Its room is kept while the numbers load.
  facts: { minHeight: type.metric.lineHeight },
});
