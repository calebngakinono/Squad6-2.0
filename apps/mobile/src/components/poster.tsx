import type { ReactNode, RefObject } from "react";
import { Image, PixelRatio, StyleSheet, View } from "react-native";
import { T, type TextTone } from "@/components/screen-text";
import type { CardHandle } from "@/lib/share-image";
import { Field, useTheme } from "@/theme/theme";
import { palette } from "@/theme/tokens";

/** The picture is 1,080 × 1,350 pixels on every phone. It is laid out on 360 × 450 units, and `px` turns them into points. */
const WIDE = 360;
const TALL = 450;
const unit = 1080 / WIDE / PixelRatio.get();
export const px = (n: number) => n * unit;

type Props = {
  /** How wide it stands on this screen. The picture itself keeps its size. */
  width: number;
  picture: RefObject<CardHandle | null>;
  /** Everything it says, in one sentence. */
  label: string;
  children: ReactNode;
};

// A picture that leaves the app (a workout, an achievement, an invitation). For other people: its words don't follow this phone's text size.
export function Poster({ width, picture, label, children }: Props) {
  const { color } = useTheme();
  return (
    <View style={{ width, height: (width * TALL) / WIDE, overflow: "hidden" }} accessible accessibilityRole="image" accessibilityLabel={label}>
      <Field>
        <View ref={picture} collapsable={false} style={[styles.sheet, { transform: [{ scale: width / px(WIDE) }] }]}>
          {children}
        </View>
      </Field>
      {/* Only here: on a dark page its lower half would have no edge. The picture that goes out is drawn without it. */}
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.edge, { borderColor: color.border }]} />
    </View>
  );
}

/** Side by side they are equally wide, unless one has more digits than this. */
const DIGITS = 5;

/** One number on it, and what it is. `color`: that of the words around it, where they have their own. `unit`: one of the picture's, where it has another size than here. */
export function PosterFact({ value, label, tone, size = 26, color, unit: at = unit }: { value: string; label: string; tone?: TextTone; size?: number; color?: string; unit?: number }) {
  const own = color ? { color } : null;
  return (
    <View style={{ flex: Math.max(DIGITS, value.length) }}>
      <T variant="metric" tone={tone ?? "text"} numeric maxFontSizeMultiplier={1} numberOfLines={1} adjustsFontSizeToFit style={[{ fontSize: at * size, lineHeight: at * (size + 3) }, own]}>
        {value}
      </T>
      <T variant="small" tone="textSecondary" maxFontSizeMultiplier={1} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={[{ fontSize: at * 13, lineHeight: at * 17 }, own]}>
        {label}
      </T>
    </View>
  );
}

/** Where it comes from. */
export const PosterBrand = ({ color }: { color?: string }) => (
  <View style={styles.from}>
    <Image source={require("@/assets/images/icon.png")} style={styles.mark} accessible={false} accessibilityIgnoresInvertColors />
    <T variant="brand" maxFontSizeMultiplier={1} style={[styles.brand, color ? { color } : null]}>
      Squad Six
    </T>
  </View>
);

/** That along the lower edge, with something at the other end. */
export const PosterFoot = ({ color, children }: { color?: string; children?: ReactNode }) => (
  <View style={styles.foot}>
    <PosterBrand color={color} />
    {children}
  </View>
);

export const posterText = StyleSheet.create({
  small: { fontSize: px(13), lineHeight: px(17) },
});

const styles = StyleSheet.create({
  sheet: { width: px(WIDE), height: px(TALL), transformOrigin: "top left", backgroundColor: palette.field.background, overflow: "hidden" },
  foot: { position: "absolute", left: px(20), right: px(20), bottom: px(15), flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: px(16) },
  from: { flexDirection: "row", alignItems: "center", gap: px(7) },
  mark: { width: px(24), height: px(24), borderRadius: px(12) },
  brand: { fontSize: px(18), lineHeight: px(22) },
  edge: { borderWidth: 1 },
});
