import { seasonTypeOf } from "@squad-six/shared";
import { useId, useState, type ReactNode } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import Animated, { useAnimatedStyle } from "react-native-reanimated";
import Svg, { Rect } from "react-native-svg";
import { Piece, Sky, type Ink } from "@/components/scenery";
import { T } from "@/components/screen-text";
import { TopWords } from "@/components/top-words";
import { Lit } from "@/features/workout/sunrise";
import { useOnce } from "@/lib/use-once";
import { lakes, lanterns, metals, workout } from "@/theme/print-files";
import { Field } from "@/theme/theme";
import { layout, motion, palette, space } from "@/theme/tokens";
import { climbOf, type Peak } from "./climb-line";
import { tierLabel, type Level } from "./view";

/** The mountains come up one after the other, the lowest first. Then the light comes down each of them. */
const EACH = 120;
const RISE = 460;
const LIGHT = { after: 420, for: motion.duration.count };
/** How far a mountain comes up, in points. */
const DEEP = 44;
/** The ground's drawing: how tall it is, and how far down in it the mountains stand. */
const GROUND = 70;
const FEET = 38;
/** How far a mountain's own feet reach out of its box, in units of its drawing. */
const OUT = { left: 20, right: 24, under: 6 };

const METAL: Record<string, 1 | 2 | 3> = { gold: 1, silver: 2, bronze: 3 };
/** A mountain in the metal of its level, lit like the peaks on the coins (design/assets/prints/medals.mjs). */
const struck = ({ glint, top, mid, deep, line }: Ink): Ink => ({ lit: glint, gold: top, half: mid, rock: line, shade: deep, ice: mid, deep: line });

type Props = {
  today: string;
  /** Null until they are known: only the night. */
  levels: readonly Level[] | null;
  title: string | null;
  line: string | null;
  /** How far down a header lies over it. */
  header: number;
};

// The week's own picture, in the same night as the squad's lanterns: a mountain for every level, in its metal. The light comes
// down from the summit as far as I am, like it does in a workout. Decorative: the levels below it say the same in words.
export function Climb({ today, levels, title, line, header }: Props) {
  const { width } = useWindowDimensions();
  const { sky, ink } = lakes[seasonTypeOf(today)].night;
  const { k, floor, words, peaks } = climbOf(levels?.length ?? 0, { width, header });
  const from = Math.floor(floor - FEET * k);
  return (
    <Field>
      <View style={styles.page}>
        <View style={StyleSheet.absoluteFill} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <Sky stops={sky} width={width} height={floor}>
            <Piece of={lanterns.stars} ink={ink} y={header - space.xxl} k={k} />
          </Sky>
          {/* The highest stands at the back. */}
          {peaks.map((peak, i) => <Mountain key={levels![i].tier} turn={i} peak={peak} share={levels![i].share} night={ink} metal={struck(metals[METAL[levels![i].tier] ?? 1])} />).reverse()}
          <Svg width={width} height={GROUND * k + DEEP} style={[styles.part, { top: from }]}>
            <Piece of={workout.ground} ink={ink} k={k} />
            <Rect y={GROUND * k - 1} width={width} height={DEEP + 1} fill={palette.field.background} />
          </Svg>
          <View style={[styles.names, { top: floor + space.sm }]}>
            {levels?.map(({ tier }) => (
              <T key={tier} variant="label" align="center" numberOfLines={1} maxFontSizeMultiplier={layout.largeText} style={styles.name}>
                {tierLabel(tier)}
              </T>
            ))}
          </View>
        </View>
        <View style={{ marginTop: words + space.xs }}>
          <TopWords title={title} line={line} />
        </View>
      </View>
    </Field>
  );
}

type MountainProps = { turn: number; peak: Peak; share: number; night: Ink; metal: Ink };

function Mountain({ turn, peak: { shape, x, y, scaleX, scaleY }, share, night, metal }: MountainProps) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const up = useOnce(turn * EACH, RISE);
  const rise = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - up.get()) * DEEP }] }));
  // What was lit before stays, and the light comes further down over it.
  const [light, setLight] = useState({ from: 0, to: share });
  if (light.to !== share) setLight({ from: Math.min(light.to, share), to: share });
  const drawing = workout[`mountain_${shape}`];
  const box = { width: (120 + OUT.left + OUT.right) * scaleX, height: (100 + OUT.under) * scaleY };
  const drawn = (children: ReactNode) => (
    <Svg {...box} viewBox={`${-OUT.left} 0 ${120 + OUT.left + OUT.right} ${100 + OUT.under}`} preserveAspectRatio="none" style={StyleSheet.absoluteFill}>
      {children}
    </Svg>
  );
  const lit = (to: number, which: string) => drawn(<Lit art={drawing.drawing().art} ink={metal} to={to} id={id + which} />);
  return (
    <Animated.View style={[styles.part, { left: x - OUT.left * scaleX, top: y }, box, rise]}>
      {drawn(<Piece of={drawing} ink={night} k={1} />)}
      {light.from > 0 ? lit(light.from, "a") : null}
      {light.to > light.from ? (
        <Dawning key={light.to} after={LIGHT.after + turn * EACH}>
          {lit(light.to, "b")}
        </Dawning>
      ) : null}
    </Animated.View>
  );
}

function Dawning({ after, children }: { after: number; children: ReactNode }) {
  const on = useOnce(after, LIGHT.for);
  const shown = useAnimatedStyle(() => ({ opacity: on.get() }));
  return <Animated.View style={[StyleSheet.absoluteFill, shown]}>{children}</Animated.View>;
}

const styles = StyleSheet.create({
  // It covers the squad's picture, also where that one is taller.
  page: { flexGrow: 1, overflow: "hidden", backgroundColor: palette.field.background },
  part: { position: "absolute", left: 0 },
  names: { position: "absolute", left: 0, right: 0, flexDirection: "row" },
  name: { flex: 1 },
});
