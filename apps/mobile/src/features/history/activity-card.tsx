import { StyleSheet, View } from "react-native";
import { Avatar } from "@/components/avatar";
import { T } from "@/components/screen-text";
import { useTheme } from "@/theme/theme";
import { borderWidth, radius, space } from "@/theme/tokens";

type Props = {
  name: string;
  nameForInitials: string | null;
  avatarPath: string | null;
  when: string;
  activity: string;
  minutes: number;
  /** "+42" when it counted, otherwise the outcome in a word ("No points", "In review"). */
  outcome: string;
  earned: boolean;
  width: number;
};

// A teammate's workout as a small activity card: who and when, the activity in display type, then a
// labelled stat row (Time, Points). Shown side by side in "Squad lately" on Home.
export function ActivityCard(p: Props) {
  const t = useTheme();
  return (
    <View
      style={[styles.card, { width: p.width, backgroundColor: t.color.surface }]}
      accessible
      accessibilityLabel={`${p.name}, ${p.activity}, ${p.when}, ${p.minutes} minutes, ${p.outcome}`}
    >
      <View style={styles.head}>
        <Avatar name={p.nameForInitials} path={p.avatarPath} size={32} tone="raised" reportable />
        <View style={styles.headText}>
          <T variant="label" numberOfLines={1}>
            {p.name}
          </T>
          <T variant="caption" tone="textMuted" numberOfLines={1}>
            {p.when}
          </T>
        </View>
      </View>
      <T variant="title" numberOfLines={1}>
        {p.activity}
      </T>
      <View style={styles.stats}>
        <View style={styles.stat}>
          <T variant="caption" tone="textMuted">
            Time
          </T>
          <T variant="headline" numeric>{`${p.minutes}m`}</T>
        </View>
        <View style={[styles.stat, styles.divided, { borderLeftColor: t.color.border }]}>
          <T variant="caption" tone="textMuted">
            Points
          </T>
          <T variant="headline" numeric tone={p.earned ? "accent" : "textMuted"} numberOfLines={1}>
            {p.outcome}
          </T>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.tile, borderCurve: "continuous", padding: space.md, gap: space.sm + space.xs },
  head: { flexDirection: "row", alignItems: "center", gap: space.sm },
  headText: { flex: 1, gap: 1 },
  stats: { flexDirection: "row", gap: space.md },
  stat: { gap: 2, flexShrink: 1 },
  divided: { borderLeftWidth: borderWidth.thin, paddingLeft: space.md },
});
