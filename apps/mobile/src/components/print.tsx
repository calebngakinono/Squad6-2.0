import { useId, type ReactNode } from "react";
import { Image, StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";
import Svg, { ClipPath, Defs, G, LinearGradient, Path, Stop } from "react-native-svg";
import { metals } from "@/theme/print-files";
import type { Artwork, Drawing, Layer } from "@/theme/prints";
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
  const colors = width > MEDIUM ? <Live artwork={artwork} /> : <Picture artwork={artwork} size={width > SMALL ? "medium" : "small"} />;
  return (
    <View style={[{ width, aspectRatio: 4 / 5 }, style]} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {inked < 1 ? <Live artwork={artwork} proof /> : null}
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

const Picture = ({ artwork: { cup, ...print }, size }: { artwork: Artwork; size: "small" | "medium" }) =>
  [print, ...(cup ? [cup] : [])].map((one, i) => <Image key={i} source={one[size]()} style={styles.picture} accessible={false} accessibilityIgnoresInvertColors />);

function Live({ artwork: { drawing, cup }, proof = false }: { artwork: Artwork; proof?: boolean }) {
  const [dark, light] = useProofInks();
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  // design/assets/build.mjs makes the ready-made proofs the same way.
  const ink = (hex: string) => (proof ? mix(dark, light, Math.min(1, Math.max(0, lightness(hex) - 0.1) * 1.1)) : hex);
  return (
    <Block drawing={drawing()} ink={ink}>
      {cup ? <Shapes art={cup.drawing().art} ink={(tone) => ink(metals[cup.metal][tone])} id={`c${id}`} /> : null}
    </Block>
  );
}

/** A drawing with its sky and its uneven edge, as large as the view around it. */
export function Block({ drawing: { size: [w, h], edge, sky, art }, ink = (hex) => hex, children }: { drawing: Drawing; ink?: (hex: string) => string; children?: ReactNode }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  return (
    <Svg width="100%" height="100%" viewBox={`0 0 ${w} ${h}`}>
      <Defs>
        <ClipPath id={`edge${id}`}>
          <Path d={edge} />
        </ClipPath>
        <LinearGradient id={`sky${id}`} x1="0" y1="0" x2={sky.tilt} y2="1">
          {sky.stops.map(([at, hex]) => (
            <Stop key={at} offset={at} stopColor={ink(hex)} />
          ))}
        </LinearGradient>
      </Defs>
      <Path d={sky.d} fill={`url(#sky${id})`} />
      <G clipPath={`url(#edge${id})`}>
        <Shapes art={art} ink={ink} id={`g${id}`} />
        {children}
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

/** The one ink of a proof on this theme's paper: how it prints what is dark, and what is light. */
export function useProofInks(): [dark: string, light: string] {
  const { surface, surfaceRaised, textMuted } = useTheme().color;
  return lightness(surface) < 0.5 ? [surfaceRaised, textMuted] : [mix(textMuted, surface, 0.35), surface];
}

const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

/** How light an ink is, 0 to 1. */
function lightness(hex: string) {
  const [r, g, b] = channels(hex);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

/** The color `share` of the way from one to the other. */
function mix(from: string, to: string, share: number) {
  const end = channels(to);
  return `#${channels(from).map((v, i) => Math.round(v + (end[i] - v) * share).toString(16).padStart(2, "0")).join("")}`;
}

const styles = StyleSheet.create({
  picture: { position: "absolute", width: "100%", height: "100%" },
  inked: { position: "absolute", left: 0, right: 0, bottom: 0, overflow: "hidden" },
  whole: { position: "absolute", bottom: 0, aspectRatio: 4 / 5 },
  // The brand's italic in the cream every print uses for its number.
  words: { position: "absolute", color: "#FFF1DF", fontFamily: fontFaces.athletic["800"], includeFontPadding: false },
});
