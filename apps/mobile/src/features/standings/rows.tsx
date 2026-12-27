import { StyleSheet, useWindowDimensions, View } from "react-native";
import { Avatar } from "@/components/avatar";
import { Icon } from "@/components/icon";
import { ListRow } from "@/components/list-row";
import { NameMarks, useNameMarkLabels } from "@/components/name-marks";
import { T } from "@/components/screen-text";
import { SquadAvatar } from "@/features/squads/squad-photo";
import { useTheme } from "@/theme/theme";
import { layout, size, space } from "@/theme/tokens";
import { formatPoints, movementOf, nameOf, type Entry } from "./view";

/** A squad's shield, or an athlete's round picture. */
export function Mark({ row, squads, size }: { row: Entry; squads: boolean; size: number }) {
  return squads ? <SquadAvatar squadId={row.subject_id} size={size} /> : <Avatar name={row.name} path={row.avatar_path} size={size} tone={row.is_me ? "accent" : "raised"} />;
}

/** The number of a place: the first three in their metal, mine in teal. */
export function Rank({ row: { rank, is_me } }: { row: Entry }) {
  const { medal } = useTheme();
  const metal = rank === 1 || rank === 2 || rank === 3 ? { color: medal[rank] } : null;
  return (
    <T variant="rank" tone={is_me ? "accent" : "textSecondary"} align="center" numberOfLines={1} adjustsFontSizeToFit style={[styles.number, metal]}>
      {rank}
    </T>
  );
}

type Props = {
  row: Entry;
  squads: boolean;
  /** On a board with more than one city. */
  city?: boolean;
  /** What there is to say about its place: why it has none, or how far the next one is. */
  note?: string;
  onOpen: (id: string) => void;
};

/** One line of a board: the place with what has changed since yesterday, who it is, and the points. */
export function BoardRow({ row, squads, city = false, note, onOpen }: Props) {
  const name = nameOf(row, squads);
  const large = useWindowDimensions().fontScale > layout.largeText;
  const marks = useNameMarkLabels([squads ? null : row.subject_id])[row.subject_id];
  const moved = movementOf(row);
  const tone = row.is_me ? "accent" : "text";
  const points = row.points === null ? null : formatPoints(row.points);
  const under = note ?? (city && row.city ? row.city : undefined);
  return (
    <ListRow
      title={name}
      titleLines={large ? 4 : 2}
      titleAccessory={marks ? <NameMarks userId={row.subject_id} /> : undefined}
      subtitle={under}
      highlighted={row.is_me}
      chevron={false}
      onPress={() => onOpen(row.subject_id)}
      accessibilityLabel={[row.rank === null ? null : `Place ${row.rank}`, name, marks, squads && row.is_me ? "your squad" : null, under, points && `${points} points`, moved?.words].filter(Boolean).join(", ")}
      leading={
        <View style={styles.lead}>
          {row.rank === null ? null : (
            <View style={styles.rank}>
              <Rank row={row} />
              {moved ? <Moved {...moved} /> : null}
            </View>
          )}
          <Mark row={row} squads={squads} size={size.avatar.small} />
        </View>
      }
      trailing={
        <T variant="metric" tone={tone} numeric style={styles.points}>
          {points}
        </T>
      }
    />
  );
}

/** The sign and the number of places. The words for it are the row's. */
function Moved({ up, places }: { up: boolean; places: number }) {
  const { color } = useTheme();
  return (
    <View style={styles.moved}>
      <Icon name={up ? "up" : "down"} size={10} color={up ? color.success : color.textMuted} />
      <T variant="caption" tone={up ? "success" : "textMuted"} numeric maxFontSizeMultiplier={1.4}>
        {places}
      </T>
    </View>
  );
}

/** Rows that are left out here. */
export function Break() {
  const { color } = useTheme();
  return (
    <View style={styles.break} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {[0, 1, 2].map((i) => (
        <View key={i} style={[styles.dot, { backgroundColor: color.borderStrong }]} />
      ))}
    </View>
  );
}

const RANK = 40;

const styles = StyleSheet.create({
  // As tall with a movement under the place as without one.
  lead: { flexDirection: "row", alignItems: "center", gap: space.sm, minHeight: 46, marginVertical: -space.xs },
  rank: { width: RANK, alignItems: "center" },
  number: { fontSize: 26, lineHeight: 30 },
  points: { fontSize: 24, lineHeight: 28 },
  moved: { flexDirection: "row", alignItems: "center", gap: 3, marginTop: -space.xxs },
  // Under the places.
  break: { width: RANK, alignItems: "center", gap: space.xs, paddingVertical: space.inset },
  dot: { width: 4, height: 4, borderRadius: 2 },
});
