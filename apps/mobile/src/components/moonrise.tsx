import type { SeasonType } from "@squad-six/shared";
import type { ReactNode } from "react";
import { StyleSheet, useWindowDimensions, View, type LayoutChangeEvent } from "react-native";
import Animated, { useAnimatedStyle } from "react-native-reanimated";
import Svg from "react-native-svg";
import { useOnce } from "@/lib/use-once";
import { summit } from "@/theme/print-files";
import { layout, space, state } from "@/theme/tokens";
import { PressScale } from "./press-scale";
import { Piece } from "./scenery";
import { T } from "./screen-text";
import { inkOf, SeasonPlace } from "./season-place";
import { shelfOf, summitOf } from "./summit-line";

export type Winner = {
  id: string;
  /** Their picture: how large, and the color of its ring. */
  face: (size: number, ring: string) => ReactNode;
  /** "Squad of the Month" */
  award: string;
  name: string;
  /** Me, or my squad. */
  mine: "you" | "your squad" | null;
  /** "15,200 points" */
  line: string | null;
  onPress: () => void;
};

type Props = {
  season: SeasonType;
  /** Side by side, three at most. Null until it is known. */
  winners: readonly Winner[] | null;
  /** How far down a header lies over it. */
  header: number;
  /** The words over it. */
  children: ReactNode;
  onWords?: (event: LayoutChangeEvent) => void;
};

/** They come one after the other, then the moon behind them. */
const EACH = 160;
const COME = 320;
const MOON = { after: 2 * EACH, for: 1100 };

// The night of a month: its moon over the place of its season, and on the stone in front whoever won its two main awards. They
// stand equally high, because neither is a place on a board. Each opens their award.
export function Moonrise({ season, winners, header, children, onWords }: Props) {
  const { width } = useWindowDimensions();
  const { k, base } = summitOf(width);
  const { stone, mark } = shelfOf(width, winners?.length ?? 2);
  const ink = inkOf(season, "moon");
  const up = useOnce(MOON.after, MOON.for, { now: winners !== null });
  return (
    <SeasonPlace
      season={season}
      light="moon"
      up={up}
      header={header}
      words={children}
      onWords={onWords}
      ground={
        <Svg width={width} height={base - stone + 1} style={[styles.stone, { top: stone }]}>
          <Piece of={summit.mantel} ink={ink} k={k} />
        </Svg>
      }
    >
      <View style={[styles.row, { minHeight: base }]}>
        {winners?.map((winner, i) => <Standing key={winner.id} of={winner} order={i} mark={mark} ring={ink.rim} foot={base} />)}
      </View>
    </SeasonPlace>
  );
}

function Standing({ of: { face, award, name, mine, line, onPress }, order, mark, ring, foot }: { of: Winner; order: number; mark: { size: number; top: number }; ring: string; foot: number }) {
  const here = useOnce(order * EACH, COME);
  const arrive = useAnimatedStyle(() => ({ opacity: here.get(), transform: [{ translateY: (1 - here.get()) * space.md }] }));
  const shown = useAnimatedStyle(() => ({ opacity: here.get() }));
  return (
    <PressScale
      accessibilityRole="button"
      accessibilityLabel={[award, mine === "your squad" ? `${name}, your squad` : name, line].filter(Boolean).join(". ")}
      accessibilityHint="Opens this award"
      onPress={onPress}
      style={({ pressed }) => [styles.column, { paddingTop: foot + space.xs }, pressed && { opacity: state.pressedOpacity }]}
    >
      <Animated.View style={[styles.face, { top: mark.top, height: mark.size }, arrive]}>{face(mark.size, ring)}</Animated.View>
      <Animated.View style={[styles.words, shown]}>
        <T variant="caption" tone="textMuted" align="center" maxFontSizeMultiplier={layout.largeText}>
          {/* Where three share the width, all of them break before the same words. */}
          {award.replace(" of the ", " of\u00a0the\u00a0")}
        </T>
        <T variant="headline" tone={mine ? "accent" : "text"} align="center" numberOfLines={2} maxFontSizeMultiplier={layout.largeText}>
          {name}
        </T>
        {line ? (
          <T variant="small" tone="textSecondary" numeric align="center" maxFontSizeMultiplier={layout.largeText}>
            {line}
          </T>
        ) : null}
      </Animated.View>
    </PressScale>
  );
}

const styles = StyleSheet.create({
  stone: { position: "absolute", left: 0 },
  row: { flexDirection: "row", paddingHorizontal: space.sm, paddingBottom: space.md },
  column: { flex: 1, alignItems: "center" },
  face: { position: "absolute", left: 0, right: 0, alignItems: "center" },
  words: { alignSelf: "stretch", gap: space.xxs, paddingHorizontal: space.sm },
});
