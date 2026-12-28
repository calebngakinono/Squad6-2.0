import { useId, type ReactNode } from "react";
import { Image, StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";
import Svg, { ClipPath, Defs, G, LinearGradient, Path, Rect, Stop } from "react-native-svg";
import { metals, proofInks } from "@/theme/print-files";
import { CREAM, type Artwork, type Drawing, type Layer } from "@/theme/prints";
import { inProof } from "@/theme/proof";
import { useTheme } from "@/theme/theme";
import { fontFaces } from "@/theme/tokens";

/** Up to these widths a print is a ready-made picture. Drawn live, every shape in it is a view of its own, a hundred in some of them. */
const SMALL = 56;
const MEDIUM = 168;

type Props = {
  artwork: Artwork;
  /** In points; 44 suits a list row. A print is always four wide to five tall. */
  width?: number;
  /** The edition in its corner ("DEC ’26"). Leave it out below about 100 points: the words beside the picture say it. */
  words?: string | null;
  /** How much of it has its colors, from the ground up. 1 is earned. Before that the rest is a first proof, in one ink. */
  inked?: number;
  style?: StyleProp<ViewStyle>;
};

// One of Squad Six's own prints (design/assets). Decorative: the words next to it carry the meaning, so screen readers
// skip it. It looks the same in light and dark, as a picture on a wall does.
export function Print({ artwork, width = 44, words, inked = 1, style }: Props) {
  const paper = usePaper();
  const live = width > MEDIUM;
  const colors = live ? <Live artwork={artwork} /> : <Picture artwork={artwork} size={width > SMALL ? "medium" : "small"} />;
  return (
    <View style={[{ width, aspectRatio: 4 / 5 }, style]} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {inked >= 1 ? null : artwork.proof && !live ? <Ready source={artwork.proof[paper]()} /> : <Live artwork={artwork} proof={paper} />}
      {inked >= 1 ? (
        colors
      ) : inked > 0 ? (
        <View style={[styles.inked, { height: `${inked * 100}%` }]}>
          <View style={[styles.whole, { width }]}>{colors}</View>
        </View>
      ) : null}
      {words ? (
        <Text
          allowFontScaling={false}
          numberOfLines={1}
          style={[styles.words, { left: width * 0.075, right: width * 0.05, bottom: width * 0.045, fontSize: width * 0.158, lineHeight: width * 0.17 }]}
        >
          {words}
        </Text>
      ) : null}
    </View>
  );
}

/**
 * A print out to the edges of whatever it fills, which has to be four wide to five tall as well: a picture that is shared, or a
 * post. It has no uneven edge there, a little more ground for the words, and no number, because the words say it.
 */
export const Bleed = ({ artwork }: { artwork: Artwork }) => (
  <View style={StyleSheet.absoluteFill} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
    <Live artwork={artwork} bleed />
  </View>
);

/** What that shows of a drawing, on the drawing's own grid. */
const BLEED = "24 100 1152 1440";

const Ready = ({ source }: { source: number }) => <Image source={source} style={styles.picture} accessible={false} accessibilityIgnoresInvertColors />;

const Picture = ({ artwork: { cup, ...print }, size }: { artwork: Artwork; size: "small" | "medium" }) => [print, ...(cup ? [cup] : [])].map((one, i) => <Ready key={i} source={one[size]()} />);

function Live({ artwork: { drawing, cup }, proof, bleed }: { artwork: Artwork; /** As a first proof on this paper. */ proof?: Paper; bleed?: boolean }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const ink = (hex: string) => (proof ? inProof(hex, proofInks[proof]) : hex);
  return (
    <Block drawing={drawing()} ink={ink} bleed={bleed}>
      {cup ? <Shapes art={cup.drawing().art} ink={(tone) => ink(metals[cup.metal][tone])} id={`c${id}`} /> : null}
    </Block>
  );
}

type BlockProps = { drawing: Drawing; ink?: (hex: string) => string; bleed?: boolean; children?: ReactNode };

/** A drawing with its sky and its uneven edge, as large as the view around it. */
export function Block({ drawing: { size: [w, h], edge, sky, art, number }, ink = (hex) => hex, bleed = false, children }: BlockProps) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  return (
    <Svg width="100%" height="100%" viewBox={bleed ? BLEED : `0 0 ${w} ${h}`}>
      <Defs>
        {bleed ? null : (
          <ClipPath id={`edge${id}`}>
            <Path d={edge} />
          </ClipPath>
        )}
        <LinearGradient id={`sky${id}`} x1="0" y1="0" x2={sky.tilt} y2="1">
          {sky.stops.map(([at, hex]) => (
            <Stop key={at} offset={at} stopColor={ink(hex)} />
          ))}
        </LinearGradient>
      </Defs>
      {bleed ? <Rect width={w} height={h} fill={`url(#sky${id})`} /> : <Path d={sky.d} fill={`url(#sky${id})`} />}
      <G clipPath={bleed ? undefined : `url(#edge${id})`}>
        <Shapes art={art} ink={ink} id={`g${id}`} />
        {children}
        {number && !bleed ? <Path d={number[1]} fill={ink(number[0])} /> : null}
      </G>
    </Svg>
  );
}

/** The flat shapes of a drawing. `ink` turns each color into the one to print. */
export function Shapes({ art, ink, id }: { art: Layer[]; ink: (color: string) => string; id: string }) {
  return art.map((layer, i) =>
    Array.isArray(layer) ? (
      <Path key={i} d={layer[1]} fill={ink(layer[0])} opacity={layer[2]} />
    ) : (
      <G key={i}>
        <Defs>
          <ClipPath id={`${id}${i}`}>
            <Path d={layer.clip} />
          </ClipPath>
        </Defs>
        <G clipPath={`url(#${id}${i})`}>
          <Shapes art={layer.art} ink={ink} id={`${id}${i}x`} />
        </G>
      </G>
    ),
  );
}

type Paper = keyof typeof proofInks;

/** Which paper a proof is printed on here. */
export const usePaper = (): Paper => (useTheme().mode === "light" ? "light" : "dark");

const styles = StyleSheet.create({
  picture: { position: "absolute", width: "100%", height: "100%" },
  inked: { position: "absolute", left: 0, right: 0, bottom: 0, overflow: "hidden" },
  whole: { position: "absolute", bottom: 0, aspectRatio: 4 / 5 },
  // The brand's italic, like its number.
  words: { position: "absolute", color: CREAM, fontFamily: fontFaces.athletic["800"], includeFontPadding: false },
});
