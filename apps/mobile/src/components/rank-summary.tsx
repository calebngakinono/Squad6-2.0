import { StyleSheet, useWindowDimensions, View } from "react-native";
import { Icon } from "@/components/icon";
import { T } from "@/components/screen-text";
import { useTheme } from "@/theme/theme";
import { layout, space } from "@/theme/tokens";

type Standing = { rank: number | null; points: number; place?: string };
type Props = { athlete: Standing | null; squad: Standing | null; pointsToNext: number | null };

function Position({ entry, personal }: { entry: Standing; personal: boolean }) {
  const title = personal ? "You" : "Squad";
  const label = entry.place ? `${title} · ${entry.place}` : title;
  const points = entry.points.toLocaleString();
  return (
    <View accessible accessibilityLabel={`${label}, ${entry.rank ? "rank " + entry.rank : "unranked"}, ${points} points`} style={styles.position}>
      {entry.rank != null ? <T variant="rank" tone={personal ? "accent" : "text"} numeric>#{entry.rank.toLocaleString()}</T> : null}
      <View style={styles.details}>
        <T variant="button">{label}</T>
        <T variant="label" numeric tone="textMuted">{entry.rank == null ? "Unranked · " : ""}{points} pts</T>
      </View>
    </View>
  );
}

// Use the server's own next-rank gap, including ties. Never infer it from a partial page.
export function RankSummary({ athlete, squad, pointsToNext }: Props) {
  const { color } = useTheme();
  const { width, fontScale } = useWindowDimensions();
  const stacked = fontScale > layout.largeText || width < 350 ||
    [athlete, squad].some((entry) => entry && (entry.place || (entry.rank ?? 0) >= 1000 || entry.points >= 100000 || entry.rank == null));
  if (!athlete && !squad) return null;
  return (
    <View style={styles.summary}>
      <View style={[styles.stats, !stacked && styles.inline]}>
        {athlete ? <Position entry={athlete} personal /> : null}
        {athlete && squad && !stacked ? <View style={{ width: 1, backgroundColor: color.border }} /> : null}
        {squad ? <Position entry={squad} personal={false} /> : null}
      </View>
      {athlete?.rank && pointsToNext != null && pointsToNext > 0 ? (
        <View style={styles.next}>
          <Icon name="arrow.up.right" color={color.accentText} />
          <T variant="small" tone="textSecondary" style={styles.details}>
            <T variant="button" numeric>{pointsToNext.toLocaleString()} {pointsToNext === 1 ? "pt" : "pts"}</T> to pass the next athlete
          </T>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  summary: { gap: space.inset },
  stats: { gap: space.md },
  inline: { flexDirection: "row" },
  position: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: space.sm, flexGrow: 1, flexBasis: "auto", flexShrink: 1 },
  details: { flexShrink: 1, gap: space.xxs },
  next: { flexDirection: "row", alignItems: "center", gap: space.sm },
});
