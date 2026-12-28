import type { WorkoutMetric } from "@squad-six/shared";
import { StyleSheet, View } from "react-native";
import { T } from "@/components/screen-text";
import { SectionHeader } from "@/components/section-header";
import { splitUnit } from "@/components/stat";
import { useUnitSystem } from "@/features/settings/units";
import { useTheme } from "@/theme/theme";
import { space } from "@/theme/tokens";
import { formatDuration } from "./machine";
import { formatDistance } from "./result-format";

/** The measurements of a workout, by what measured them. A GPS distance of zero means GPS recorded none, not that nobody moved. */
export function measuresOf(metrics: readonly WorkoutMetric[]) {
  const by = (which: WorkoutMetric["metric"], ...sources: WorkoutMetric["source"][]) => metrics.find((m) => m.metric === which && m.value > 0 && sources.includes(m.source));
  const gps = by("distance_m", "gps");
  return {
    gps,
    distance: gps ?? by("distance_m", "healthkit", "health_connect"),
    steps: by("steps", "pedometer"),
    heartRate: by("avg_heart_rate", "healthkit", "health_connect"),
    energy: by("active_energy_kcal", "healthkit", "health_connect"),
  };
}

type Props = {
  seconds: number;
  metrics: readonly WorkoutMetric[];
  /** The app behind its health record, if that is known ("Ladder"). */
  app: string | null;
  /** The whole workout came from there, its time too. */
  imported?: boolean;
};

// Everything that was measured in a workout, each with where it came from.
export function Measured({ seconds, metrics, app, imported = false }: Props) {
  const miles = useUnitSystem() === "us";
  const { gps, distance, steps, heartRate, energy } = measuresOf(metrics);
  const other = app ?? "another app";
  const lines = [
    { label: "Time", value: formatDuration(seconds), source: imported ? `Recorded by ${other}` : "Squad Six timer" },
    ...(distance ? [{ label: "Distance", ...splitUnit(formatDistance(distance.value, miles)), source: distance === gps ? "Phone GPS" : "Synced from Apple Health" }] : []),
    ...(steps ? [{ label: "Steps", value: steps.value.toLocaleString("en-US"), source: "Phone step counter" }] : []),
    ...(heartRate ? [{ label: "Average heart rate", value: `${Math.round(heartRate.value)}`, unit: "bpm", source: "Synced from Apple Health" }] : []),
    // Calories are always someone's estimate: say whose.
    ...(energy ? [{ label: "Active energy", value: Math.round(energy.value).toLocaleString("en-US"), unit: "kcal", source: `Estimated by ${other}, synced from Apple Health` }] : []),
  ];
  return (
    <View>
      <SectionHeader title="What was measured" />
      {lines.map((line, k) => (
        <Measure key={line.label} {...line} last={k === lines.length - 1} />
      ))}
    </View>
  );
}

function Measure({ label, value, unit, source, last }: { label: string; value: string; unit?: string; source: string; last: boolean }) {
  const { color } = useTheme();
  return (
    <View
      style={[styles.line, !last && { borderBottomColor: color.border, borderBottomWidth: StyleSheet.hairlineWidth }]}
      accessible
      accessibilityLabel={[label, unit ? `${value} ${unit}` : value, source].join(", ")}
    >
      <View style={styles.words}>
        <T variant="label">{label}</T>
        <T variant="caption" tone="textMuted">
          {source}
        </T>
      </View>
      <View style={styles.figure}>
        <T variant="metric" numeric>
          {value}
        </T>
        {unit ? (
          <T variant="label" tone="textMuted">
            {unit}
          </T>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  line: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: space.md, minHeight: 64, paddingVertical: space.inset },
  words: { flexShrink: 1, gap: 1 },
  figure: { flexDirection: "row", alignItems: "baseline", gap: space.xs, flexShrink: 1, justifyContent: "flex-end" },
});
