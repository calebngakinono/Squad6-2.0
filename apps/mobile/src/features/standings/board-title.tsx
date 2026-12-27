import type { LeaderboardScope } from "@squad-six/shared";
import { StyleSheet, View } from "react-native";
import { Icon } from "@/components/icon";
import { Pick, type PickProps } from "@/components/pick";
import { T } from "@/components/screen-text";
import { Segmented } from "@/components/segmented";
import { useTheme } from "@/theme/theme";
import { minTouch, size, space, state } from "@/theme/tokens";
import type { Board } from "./view";

type Props = {
  title: string;
  /** "64 days left". Null until it is known. */
  status: string | null;
  period: Omit<PickProps<string>, "label">;
  /** Null without a city and a squad: there is nowhere to be ranked. */
  place: Omit<PickProps<LeaderboardScope>, "label"> | null;
  board: Board;
  onBoard: (board: Board) => void;
};

/** What stands over the summit: which season, where, how long it still runs, and who is ranked. */
export function BoardTitle({ title, status, period, place, board, onBoard }: Props) {
  const { color } = useTheme();
  const pressed = (style: object) => (is: { pressed: boolean }) => [style, is.pressed && { opacity: state.pressedOpacity }];
  return (
    <View>
      <View style={styles.row}>
        <Pick label="When" {...period} reads={title} style={pressed(styles.title)}>
          <T variant="workoutTitle">{title}</T>
          <Icon name="chevron.down" size={size.icon.detail} color={color.textSecondary} />
        </Pick>
        {place ? (
          <Pick label={board === "squads" ? "Squads in" : "Athletes in"} {...place} style={pressed(styles.place)}>
            <T variant="button" numberOfLines={1} style={styles.shrink}>
              {place.options.find((o) => o.value === place.value)?.label}
            </T>
            <Icon name="chevron.down" size={12} color={color.textSecondary} />
          </Pick>
        ) : null}
      </View>
      <T variant="small" tone="textSecondary" style={styles.status}>
        {status}
      </T>
      <Segmented
        label="Rank"
        value={board}
        onChange={onBoard}
        options={[
          { value: "squads", label: "Squads" },
          { value: "people", label: "Athletes" },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", columnGap: space.md },
  title: { flexDirection: "row", alignItems: "center", gap: space.sm, minHeight: minTouch },
  // On the line the large words stand on.
  place: { flexDirection: "row", alignItems: "center", gap: space.xs + space.xxs, minHeight: minTouch, maxWidth: "100%", paddingTop: space.sm },
  shrink: { flexShrink: 1 },
  // Its line is there from the start, so nothing moves when it is known.
  status: { minHeight: 21 },
});
