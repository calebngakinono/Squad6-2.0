import { StyleSheet, View } from "react-native";
import { useCountUp } from "@/components/count-up";
import { T } from "@/components/screen-text";
import { space } from "@/theme/tokens";

type Props = {
  /** The number, already formatted ("5.24", "1,280", "12:04"). */
  value: string;
  /** What it is ("Distance", "Season points"). */
  label: string;
  /** Unit after the number, smaller ("km", "/km", "pts"). */
  unit?: string;
  /**
   * Where the number came from ("Phone GPS", "Synced from Apple Health", "Squad Six scoring"). Required by
   * the data-integrity rules for any fitness metric; optional only for non-fitness numbers like rank.
   */
  source?: string;
  /** `large` for the one hero number on a screen; `regular` for a row of stats. */
  size?: "regular" | "large";
  align?: "left" | "center";
  /** Overrides the spoken text (defaults to "label, value unit, source"). */
  accessibilityLabel?: string;
};

// A number that matters, with its label and where it came from. Numbers use tabular figures.
export function Stat({ value, label, unit, source, size = "regular", align = "left", accessibilityLabel }: Props) {
  const center = align === "center";
  // A value with no digits is a missing measurement ("Not recorded"): set it quietly, never as a billboard.
  const missing = !/\d/.test(value);
  // Plain numbers count up when they appear; the spoken label always has the real value.
  const shown = useCountUp(value);
  return (
    <View
      style={[styles.wrap, center && styles.center]}
      accessible
      accessibilityLabel={accessibilityLabel ?? [label, unit ? `${value} ${unit}` : value, source].filter(Boolean).join(", ")}
    >
      <View style={[styles.figure, center && styles.figureCenter]}>
        <T variant={missing ? "headline" : size === "large" ? "display" : "metric"} tone={missing ? "textMuted" : "text"} numeric={!missing}>
          {shown}
        </T>
        {unit ? (
          <T variant={size === "large" ? "headline" : "label"} tone="textMuted">
            {unit}
          </T>
        ) : null}
      </View>
      <T variant="small" tone="textMuted" align={align}>
        {label}
      </T>
      {source ? (
        <T variant="caption" tone="textMuted" align={align}>
          {source}
        </T>
      ) : null}
    </View>
  );
}

/**
 * Splits an already formatted "5.24 km" or "5:12 /km" into the number and its unit, so the unit can
 * be set smaller. Text only: nothing is recalculated.
 */
export function splitUnit(formatted: string): { value: string; unit?: string } {
  const at = formatted.lastIndexOf(" ");
  return at === -1 ? { value: formatted } : { value: formatted.slice(0, at), unit: formatted.slice(at + 1) };
}

const styles = StyleSheet.create({
  wrap: { gap: space.xxs },
  center: { alignItems: "center" },
  figure: { flexDirection: "row", alignItems: "baseline", gap: space.xs, flexWrap: "wrap" },
  figureCenter: { justifyContent: "center" },
});
