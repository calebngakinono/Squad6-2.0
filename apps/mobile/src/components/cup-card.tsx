import { unbroken } from "@squad-six/shared";
import { useState } from "react";
import { Image, StyleSheet, useWindowDimensions, View } from "react-native";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import { summit, summits, unlit } from "@/theme/print-files";
import { seasonPrint } from "@/theme/seasons";
import { Field } from "@/theme/theme";
import { layout, palette, radius, space } from "@/theme/tokens";
import { cardOf } from "./cup-stand-line";
import { Metal, type Cup } from "./cup-stand";
import { PressScale } from "./press-scale";
import { Piece } from "./scenery";
import { T } from "./screen-text";

type Props = {
  /** The season it was won in ("2026-fall"). */
  season: string;
  cup: Cup;
  /** "City Champion" */
  title: string;
  /** "Fall 2026" */
  line: string;
  /** What a tap does, in words: "Open your cup". */
  action: string;
  onPress: () => void;
};

const INK = palette.field.background;

// A title that nobody has opened yet: the whole landscape of its season, and in front of its sun the cup, still in the dark. The
// light comes over it on its own page (cup-stand.tsx). Its words stand on the dark side of the landscape. Very large ones have the
// width of the card, above the picture.
export function CupCard({ season, cup, title, line, action, onPress }: Props) {
  const window = useWindowDimensions();
  const width = Math.min(window.width, layout.maxWidth) - 2 * layout.gutter;
  const above = window.fontScale > layout.largeText;
  // As tall as the landscape is, or taller when the words beside the cup need it.
  const least = Math.round(width / 2);
  const [height, setHeight] = useState(least);
  const print = seasonPrint(season);
  const at = cardOf(width, height, print.sun);
  const picture = (
    <View
      style={above ? { height: least } : StyleSheet.absoluteFill}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      onLayout={(e) => setHeight(Math.round(e.nativeEvent.layout.height))}
    >
      <Image source={print.source()} style={[styles.part, at.land]} accessible={false} accessibilityIgnoresInvertColors />
      <Svg width={width} height={height - at.stone + 1} style={[styles.part, { top: at.stone }]}>
        <Piece of={summit.mantel} ink={summits[print.season].day.ink} k={at.k} />
      </Svg>
      <Svg width={width} height={height} style={styles.part}>
        <Defs>
          <LinearGradient id="side" x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor={INK} stopOpacity={0.94} />
            <Stop offset="0.4" stopColor={INK} stopOpacity={0.78} />
            <Stop offset="0.66" stopColor={INK} stopOpacity={0} />
          </LinearGradient>
          <LinearGradient id="top" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={INK} stopOpacity={1} />
            <Stop offset="0.4" stopColor={INK} stopOpacity={0} />
          </LinearGradient>
        </Defs>
        <Rect width={width} height={height} fill={above ? "url(#top)" : "url(#side)"} />
      </Svg>
      <View style={[styles.part, styles.cup, at.cup]}>
        <Metal of={cup} ink={unlit} k={at.cup.width / 120} />
      </View>
    </View>
  );
  return (
    <Field>
      <PressScale accessibilityRole="button" accessibilityLabel={[title, line, action].join(". ")} onPress={onPress} style={[styles.card, { minHeight: least }]}>
        {above ? null : picture}
        <View style={[styles.words, above ? styles.over : { maxWidth: at.words }]}>
          <T variant="sign">{unbroken(title)}</T>
          <T variant="small" tone="textSecondary">
            {line}
          </T>
          <T variant="button" tone="accent" style={styles.action}>
            {action}
          </T>
        </View>
        {above ? picture : null}
      </PressScale>
    </Field>
  );
}

const styles = StyleSheet.create({
  card: { overflow: "hidden", borderRadius: radius.card, borderCurve: "continuous", backgroundColor: INK, justifyContent: "center" },
  part: { position: "absolute", left: 0, top: 0 },
  // Drawn with its light on the left. The sun is on the right in every landscape.
  cup: { transform: [{ scaleX: -1 }] },
  words: { gap: space.xxs, padding: space.md },
  over: { paddingBottom: 0 },
  action: { paddingTop: space.sm },
});
