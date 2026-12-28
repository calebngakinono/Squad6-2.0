import { periodById, periodTitle } from "@squad-six/shared";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { Icon } from "@/components/icon";
import { NameMarks, useNameMarkLabels } from "@/components/name-marks";
import { PressScale } from "@/components/press-scale";
import { Print } from "@/components/print";
import { T } from "@/components/screen-text";
import type { Artwork } from "@/theme/prints";
import { useTheme } from "@/theme/theme";
import { layout, minTouch, size, space, state } from "@/theme/tokens";
import { pointsOf } from "./hall";
import { Mark, Rank } from "./rows";
import { nameOf, type Entry } from "./view";

type Props = {
  id: string;
  /** "Fall 2026" */
  name: string;
  /** Its first three, and me. */
  lines: Entry[];
  /** The print its champion has on the shelf. */
  artwork: Artwork | null;
  squads: boolean;
  onOpen: (id: string) => void;
  /** Its final standings, where they are this place's. */
  onSeason?: () => void;
};

/** A season that is over: its cup as a print, and beside it who came first, second and third. */
export function PastSeason({ id, name, lines, artwork, squads, onOpen, onSeason }: Props) {
  const { color } = useTheme();
  const { width, fontScale } = useWindowDimensions();
  const large = fontScale > layout.largeText;
  const print = artwork && <Print artwork={artwork} width={Math.round((width - 2 * layout.gutter) * 0.396)} />;
  const title = (
    <T variant="sign" accessibilityRole="header" accessibilityLabel={name} style={styles.shrink}>
      {periodTitle(periodById(id))}
    </T>
  );
  return (
    <View style={[styles.season, large && styles.stacked]}>
      {print ? (
        onSeason ? (
          <PressScale onPress={onSeason} accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            {print}
          </PressScale>
        ) : (
          print
        )
      ) : null}
      <View style={large ? styles.wide : styles.list}>
        {onSeason ? (
          <PressScale
            accessibilityRole="button"
            accessibilityLabel={name}
            accessibilityHint="Opens its final standings"
            onPress={onSeason}
            style={({ pressed }) => [styles.title, pressed && { opacity: state.pressedOpacity }]}
          >
            {title}
            <Icon name="chevron.right" size={size.icon.detail} color={color.textMuted} />
          </PressScale>
        ) : (
          <View style={styles.title}>{title}</View>
        )}
        {lines.map((row) => (
          <Line key={row.subject_id} row={row} squads={squads} onOpen={onOpen} />
        ))}
      </View>
    </View>
  );
}

function Line({ row, squads, onOpen }: { row: Entry; squads: boolean; onOpen: (id: string) => void }) {
  const name = nameOf(row, squads);
  const marks = useNameMarkLabels([squads ? null : row.subject_id])[row.subject_id];
  const points = row.points === null ? null : pointsOf(row.points);
  return (
    <PressScale
      accessibilityRole="button"
      accessibilityLabel={[`Place ${row.rank}`, name, marks, squads && row.is_me ? "your squad" : null, points].filter(Boolean).join(", ")}
      onPress={() => onOpen(row.subject_id)}
      style={({ pressed }) => [styles.line, pressed && { opacity: state.pressedOpacity }]}
    >
      <View style={styles.rank}>
        <Rank row={row} />
      </View>
      <Mark row={row} squads={squads} size={MARK} />
      <View style={styles.wide}>
        <View style={styles.name}>
          <T variant="label" tone={row.is_me ? "accent" : "text"} numberOfLines={2} style={styles.shrink}>
            {name}
          </T>
          {marks ? <NameMarks userId={row.subject_id} /> : null}
        </View>
        {points ? (
          <T variant="caption" tone="textMuted" numeric>
            {points}
          </T>
        ) : null}
      </View>
    </PressScale>
  );
}

const MARK = 28;

const styles = StyleSheet.create({
  season: { flexDirection: "row", gap: space.md },
  stacked: { flexDirection: "column", gap: space.sm },
  // Its large words begin level with the print's upper edge.
  list: { flex: 1, marginTop: -space.xs },
  wide: { flex: 1 },
  title: { flexDirection: "row", alignItems: "center", gap: space.xs, minHeight: minTouch },
  shrink: { flexShrink: 1 },
  line: { flexDirection: "row", alignItems: "center", gap: space.sm, minHeight: minTouch, paddingVertical: space.xxs },
  rank: { width: 26 },
  name: { flexDirection: "row", alignItems: "center", gap: space.xs },
});
