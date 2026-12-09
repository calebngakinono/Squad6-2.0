import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { useCountUp } from "@/components/count-up";
import { Icon, type SFSymbol } from "@/components/icon";
import { PressScale } from "@/components/press-scale";
import { T } from "@/components/screen-text";
import { haptic } from "@/lib/haptics";
import { elevationStyle, useTheme } from "@/theme/theme";
import { radius, space } from "@/theme/tokens";

type Props = {
  /** What it is ("Points", "Workouts"), in accent at the top. */
  title: string;
  /** An SF Symbol beside the title. */
  icon?: SFSymbol;
  /** The period or scope under the title ("This season"). */
  caption?: string;
  /** The number, already formatted ("1,280"). Plain numbers count up. */
  value: string;
  /** What VoiceOver reads for the number when `value` is shortened ("12.5K" → "12,480"). */
  spokenValue?: string;
  unit?: string;
  /** Where the number came from (required for fitness numbers by the data-integrity rules). */
  source?: string;
  /** Extra content under the number (a chart). */
  children?: ReactNode;
  /** Takes the full row instead of half. */
  wide?: boolean;
  onPress?: () => void;
  accessibilityHint?: string;
};

// A rounded metric tile, two to a row: an accent title, its period, a big ExtraBold number and where it
// came from. Lay tiles out in a row with `TileGrid`.
export function MetricTile({ title, icon, caption, value, spokenValue, unit, source, children, wide = false, onPress, accessibilityHint }: Props) {
  const t = useTheme();
  const shown = useCountUp(value);
  const said = spokenValue ?? value;
  const spoken = [title, caption, unit ? `${said} ${unit}` : said, source].filter(Boolean).join(", ");
  return (
    <PressScale
      accessible
      accessibilityRole={onPress ? "button" : undefined}
      accessibilityLabel={spoken}
      accessibilityHint={accessibilityHint}
      disabled={!onPress}
      onPress={() => {
        haptic.tap();
        onPress?.();
      }}
      scaleTo={0.97}
      style={({ pressed }) => [
        styles.tile,
        wide ? styles.wide : styles.half,
        { backgroundColor: pressed ? t.color.surfacePressed : t.color.surface },
        elevationStyle(t.elevation.raised, t.color),
      ]}
    >
      <View style={styles.head}>
        <View style={styles.titleRow}>
          {icon ? <Icon name={icon} size={16} color={t.color.textMuted} /> : null}
          <T variant="label" tone="textMuted" numberOfLines={1} style={styles.title}>
            {title}
          </T>
        </View>
        {caption ? (
          <T variant="caption" tone="textMuted" numberOfLines={1}>
            {caption}
          </T>
        ) : null}
      </View>
      <View style={styles.figure}>
        <T variant="metric" numeric style={styles.number} numberOfLines={1} adjustsFontSizeToFit>
          {shown}
        </T>
        {unit ? (
          <T variant="label" tone="textMuted">
            {unit}
          </T>
        ) : null}
      </View>
      {children}
      {source ? (
        <T variant="caption" tone="textMuted" numberOfLines={2}>
          {source}
        </T>
      ) : null}
    </PressScale>
  );
}

/** Lays MetricTiles out two to a row. */
export function TileGrid({ children }: { children: ReactNode }) {
  return <View style={styles.grid}>{children}</View>;
}

const styles = StyleSheet.create({
  grid: { flexDirection: "row", flexWrap: "wrap", gap: space.sm + space.xs },
  tile: { borderRadius: radius.tile, borderCurve: "continuous", padding: space.md, gap: space.sm, minHeight: 128, justifyContent: "space-between" },
  half: { flexBasis: "45%", flexGrow: 1 },
  wide: { flexBasis: "100%" },
  head: { gap: space.xxs },
  titleRow: { flexDirection: "row", alignItems: "center", gap: space.xs + 2 },
  title: { flexShrink: 1 },
  figure: { flexDirection: "row", alignItems: "baseline", gap: space.xs },
  number: { fontSize: 30, lineHeight: 34, flexShrink: 1 },
});
