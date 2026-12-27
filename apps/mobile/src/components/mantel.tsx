import type { ReactNode } from "react";
import { Image, ScrollView, StyleSheet, useWindowDimensions, View, type LayoutChangeEvent } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";
import { cups as cupFiles, metals, summit, summits, unlit } from "@/theme/print-files";
import { seasonPrint } from "@/theme/seasons";
import { Field } from "@/theme/theme";
import { layout, motion, palette, space, state } from "@/theme/tokens";
import { Metal, type Cup } from "./cup-stand";
import { Dusk } from "./dusk";
import { mantelOf } from "./mantel-line";
import { PressScale } from "./press-scale";
import { Piece } from "./scenery";
import { T } from "./screen-text";

export type MantelCup = {
  id: string;
  cup: { name: Cup; metal: 1 | 2 | 3 };
  name: string;
  /** Where and when it was won, or that it is new. */
  lines: string[];
  /** Nobody has opened it yet. Until then it stands in the dark. */
  waiting: boolean;
  onPress: () => void;
};

type Props = {
  /** Season by season ("2026-fall"), the last one first. */
  seasons: { season: string; cups: MantelCup[] }[];
  /** How far down a header lies over it. */
  header: number;
  /** The words over it. */
  words: ReactNode;
  onWords?: (event: LayoutChangeEvent) => void;
};

/** Up to this width a cup is a ready-made picture (print.tsx). */
const READY = 168;
/** How wide the cut between two seasons is. */
const CUT = 3;

// The cups in a trophy cabinet, side by side on one stone shelf. Each stands in front of the season it was won in: the approved
// landscapes, cut off from each other along one slanted line. A cup opens its own page.
export function Mantel({ seasons, header, words, onWords }: Props) {
  const { width, fontScale } = useWindowDimensions();
  const prints = seasons.map(({ season }) => seasonPrint(season));
  const m = mantelOf(
    width,
    seasons.map(({ cups }, i) => ({ cups: cups.length, sun: prints[i].sun })),
    fontScale > layout.largeText,
  );
  return (
    <Field>
      <View style={styles.page}>
        <View onLayout={onWords} pointerEvents="none" style={[styles.words, { marginTop: header + space.xs }]}>
          {words}
        </View>
        <Animated.View entering={FadeIn.duration(motion.duration.reveal)} style={{ marginTop: -m.behind }}>
          <ScrollView horizontal scrollEnabled={m.total > width + 1} bounces={false} overScrollMode="never" showsHorizontalScrollIndicator={false} contentContainerStyle={{ width: m.total }}>
            <View pointerEvents="none" style={[styles.picture, { width: m.total, height: m.tall }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
              {m.panels.map(({ box, land, stone }, i) => {
                const [from, to] = [Math.floor(stone.left / m.stone.tile), Math.ceil(stone.right / m.stone.tile)];
                return (
                  <View key={seasons[i].season} style={[styles.window, box, { transform: [{ rotate: `${m.lean}deg` }] }]}>
                    <View style={[styles.part, { width: box.width, height: box.height, transform: [{ rotate: `${-m.lean}deg` }] }]}>
                      <Image source={prints[i].source()} style={[styles.part, { left: land.left - box.left, top: land.top - box.top, width: land.width, height: land.height }]} accessible={false} accessibilityIgnoresInvertColors />
                      <Svg width={(to - from) * m.stone.tile} height={m.tall - m.stone.top + 1} style={[styles.part, { left: from * m.stone.tile - box.left, top: m.stone.top - box.top }]}>
                        {Array.from({ length: to - from }, (_, n) => (
                          <Piece key={n} of={summit.mantel} ink={summits[prints[i].season].day.ink} x={n * m.stone.tile} k={m.k} />
                        ))}
                      </Svg>
                    </View>
                  </View>
                );
              })}
              <Svg width={m.total} height={m.tall} style={styles.part}>
                {m.cuts.map(([top, foot]) => (
                  <Path key={top} d={`M${top} 0L${foot} ${m.tall}`} stroke={INK} strokeWidth={CUT} />
                ))}
              </Svg>
            </View>
            {seasons
              .flatMap(({ cups }) => cups)
              .map(({ id, cup, name, lines, waiting, onPress }) => (
                <PressScale
                  key={id}
                  accessibilityRole="button"
                  accessibilityLabel={[name, ...lines].join(", ")}
                  accessibilityHint="Opens this title"
                  onPress={onPress}
                  style={({ pressed }) => [{ width: m.pitch, paddingTop: m.tall }, pressed && { opacity: state.pressedOpacity }]}
                >
                  <View style={[styles.shade, { top: m.floor - 1, left: m.pitch / 2 - m.cup.width * 0.27, width: m.cup.width * 0.54 }]} />
                  <View style={[styles.cup, m.cup]}>
                    {waiting || m.cup.width > READY ? (
                      <Metal of={cup.name} ink={waiting ? unlit : metals[cup.metal]} k={m.cup.width / 120} />
                    ) : (
                      <Image source={cupFiles[cup.name].medium[cup.metal]()} style={styles.whole} accessible={false} accessibilityIgnoresInvertColors />
                    )}
                  </View>
                  <View style={styles.label}>
                    <T variant="label" align="center">
                      {/* "Runner-up" stays on one line. */}
                      {name.replace("-", "\u2060-\u2060")}
                    </T>
                    {lines.map((line) => (
                      <T key={line} variant="caption" tone={waiting ? "accent" : "textMuted"} align="center">
                        {line}
                      </T>
                    ))}
                  </View>
                </PressScale>
              ))}
          </ScrollView>
          <View pointerEvents="none" style={styles.dusk}>
            <Dusk width={width} height={m.behind + 50 * m.k} />
          </View>
        </Animated.View>
      </View>
    </Field>
  );
}

const INK = palette.field.background;

const styles = StyleSheet.create({
  page: { backgroundColor: INK, paddingBottom: space.md },
  // Over the sky, which begins behind them.
  words: { zIndex: 1, paddingHorizontal: layout.gutter },
  picture: { position: "absolute", left: 0, top: 0, overflow: "hidden" },
  window: { position: "absolute", overflow: "hidden" },
  part: { position: "absolute" },
  // Where it stands on the stone.
  shade: { position: "absolute", height: 3, borderRadius: 2, backgroundColor: INK, opacity: 0.8 },
  // Drawn with its light on the left. The sun is on the right in every landscape.
  cup: { position: "absolute", transform: [{ scaleX: -1 }] },
  whole: { width: "100%", height: "100%" },
  label: { gap: space.xxs, paddingHorizontal: space.xs, paddingTop: space.xs },
  dusk: { position: "absolute", left: 0, top: 0 },
});
