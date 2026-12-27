import type { LeaderboardRow, SeasonType } from "@squad-six/shared";
import type { ReactNode } from "react";
import { StyleSheet, useWindowDimensions, View, type LayoutChangeEvent } from "react-native";
import Animated, { useAnimatedStyle, type SharedValue } from "react-native-reanimated";
import Svg from "react-native-svg";
import { SquadAvatar } from "@/features/squads/squad-photo";
import { useOnce } from "@/lib/use-once";
import { summit } from "@/theme/print-files";
import { useTheme } from "@/theme/theme";
import { layout, space, state } from "@/theme/tokens";
import { Avatar } from "./avatar";
import { PressScale } from "./press-scale";
import { Piece, type Ink } from "./scenery";
import { T } from "./screen-text";
import { inkOf, SeasonPlace, type Light } from "./season-place";
import { ledgesOf, summitOf, type Place, type Side } from "./summit-line";

/** The third ledge comes up first, then the second, then the first. As soon as the board is known, whoever stands there comes in the same order, and last the light behind them. */
const TURN: Record<Side, number> = { right: 0, left: 1, middle: 2 };
const EACH = 160;
const RISE = 460;
const COME = 320;
/** How far a ledge comes up, in units. */
const DEEP = 52;
const DAWN = { after: 3 * EACH, for: 1100 };
const PLACE: Record<Place, string> = { 1: "First place", 2: "Second place", 3: "Third place" };

type Props = {
  season: SeasonType;
  light: Light;
  /** The board, in its order. Null until it has been read: then nobody stands there yet. */
  rows: readonly LeaderboardRow[] | null;
  squads: boolean;
  /** Under a name on a board with more than one city. */
  cities?: boolean;
  /** Whether an empty ledge can still be reached. */
  open: boolean;
  onOpen: (id: string) => void;
  /** How far down a header lies over it. */
  header: number;
  /** The words over it. */
  children: ReactNode;
  onWords?: (event: LayoutChangeEvent) => void;
};

// The top three of a board on three ledges of one rock, in the season they earned their points in. Whoever shares a place stands
// equally high, and a ledge that nobody has reached stays open.
export function Summit({ season, light, rows, squads, cities = false, open, onOpen, header, children, onWords }: Props) {
  const { width } = useWindowDimensions();
  const ink = inkOf(season, light);
  const at = summitOf(width);
  const ledges = ledgesOf(rows ?? []);
  const now = rows !== null;
  const up: Record<Side, SharedValue<number>> = {
    right: useOnce(TURN.right * EACH, RISE),
    left: useOnce(TURN.left * EACH, RISE),
    middle: useOnce(TURN.middle * EACH, RISE),
  };
  const here: Record<Side, SharedValue<number>> = {
    right: useOnce(TURN.right * EACH, COME, { now }),
    left: useOnce(TURN.left * EACH, COME, { now }),
    middle: useOnce(TURN.middle * EACH, COME, { now }),
  };
  const lit = useOnce(DAWN.after, DAWN.for, { now });
  return (
    <SeasonPlace
      season={season}
      light={light}
      up={lit}
      header={header}
      words={children}
      onWords={onWords}
      // The ledges come up out of the ground: what is still below it doesn't show between the names.
      ground={(["middle", "right", "left"] as const).map((side) => {
        const { x, y } = at.rock(side, ledges.find((l) => l.side === side)!.place);
        return <Rock key={side} side={side} x={x} y={y} k={at.k} ink={ink} up={up[side]} />;
      })}
    >
      <View style={[styles.columns, { paddingHorizontal: at.edge }]}>
        {ledges.map(({ side, place, row }) => (
          <Column key={side} place={place} row={row} at={at} rim={ink.rim} up={up[side]} here={here[side]} squads={squads} city={cities} open={open && now} onOpen={onOpen} />
        ))}
      </View>
    </SeasonPlace>
  );
}

type RockProps = { side: Side; x: number; y: number; k: number; ink: Ink; up: SharedValue<number> };

function Rock({ side, x, y, k, ink, up }: RockProps) {
  const rise = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - up.get()) * DEEP * k }] }));
  return (
    <Animated.View style={[styles.part, { left: x, top: y }, rise]}>
      <Svg width={140 * k} height={130 * k}>
        <Piece of={summit[side]} ink={ink} k={k} />
      </Svg>
    </Animated.View>
  );
}

type ColumnProps = { place: Place; row: LeaderboardRow | null; at: ReturnType<typeof summitOf>; rim: string; up: SharedValue<number>; here: SharedValue<number>; squads: boolean; city: boolean; open: boolean; onOpen: (id: string) => void };

/** Whoever stands on a ledge, their place on its rock, and under it their name and points. */
function Column({ place, row, at, rim, up, here, squads, city, open, onOpen }: ColumnProps) {
  const { color, medal } = useTheme();
  const { size, top } = at.mark(place);
  const rise = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - up.get()) * DEEP * at.k }] }));
  const arrive = useAnimatedStyle(() => ({ opacity: here.get(), transform: [{ translateY: (1 - up.get()) * DEEP * at.k + (1 - here.get()) * space.md }] }));
  const shown = useAnimatedStyle(() => ({ opacity: here.get() }));
  const name = row ? (row.is_me && !squads ? "You" : row.name?.trim() || (squads ? "Squad" : "Athlete")) : null;
  const tone = row?.is_me ? "accent" : "text";
  const town = city ? row?.city?.split(",")[0] : null;
  const body = (
    <>
      <Animated.View style={[{ height: size }, arrive]}>
        {!row ? null : squads ? (
          <SquadAvatar squadId={row.subject_id} size={size} />
        ) : (
          <Avatar name={row.name} path={row.avatar_path} size={size} tone={row.is_me ? "accent" : "raised"} ringColor={row.is_me ? color.accent : rim} ringWidth={3} />
        )}
      </Animated.View>
      <Animated.View style={rise}>
        <T variant="rank" align="center" maxFontSizeMultiplier={1} style={[place === 1 && styles.first, { color: row ? medal[place] : color.textMuted }]}>
          {place}
        </T>
      </Animated.View>
      <Animated.View style={[styles.name, shown]}>
        {name ? (
          <T variant="label" tone={tone} align="center" numberOfLines={2} maxFontSizeMultiplier={layout.largeText}>
            {name}
          </T>
        ) : open ? (
          <T variant="label" tone="textMuted" align="center" maxFontSizeMultiplier={layout.largeText}>
            Open
          </T>
        ) : null}
        {town ? (
          <T variant="caption" tone="textMuted" align="center" numberOfLines={1} maxFontSizeMultiplier={layout.largeText}>
            {town}
          </T>
        ) : null}
        {row ? (
          <T variant="metric" tone={tone} numeric align="center" numberOfLines={1} maxFontSizeMultiplier={layout.largeText}>
            {row.points.toLocaleString("en-US")}
          </T>
        ) : null}
      </Animated.View>
    </>
  );
  const style = [styles.column, { paddingTop: top }];
  if (!row || !name)
    return (
      <View style={style} accessible={open} accessibilityLabel={open ? `${PLACE[place]} is open` : undefined}>
        {body}
      </View>
    );
  return (
    <PressScale
      accessibilityRole="button"
      accessibilityLabel={[PLACE[place], squads && row.is_me ? `${name}, your squad` : name, town, `${row.points.toLocaleString("en-US")} points`].filter(Boolean).join(", ")}
      onPress={() => onOpen(row.subject_id)}
      style={({ pressed }) => [style, pressed && { opacity: state.pressedOpacity }]}
    >
      {body}
    </PressScale>
  );
}

const styles = StyleSheet.create({
  part: { position: "absolute", top: 0, left: 0 },
  columns: { flexDirection: "row", paddingBottom: space.md },
  column: { flex: 1, alignItems: "center" },
  first: { fontSize: 44, lineHeight: 50 },
  // On one line across the three, however long the names are.
  name: { marginTop: "auto", alignSelf: "stretch", paddingHorizontal: space.xs, paddingTop: space.sm },
});
