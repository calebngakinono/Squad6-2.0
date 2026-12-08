import { Image, StyleSheet, View, type ImageSourcePropType } from "react-native";
import { Icon, type SFSymbol } from "@/components/icon";
import { Scrim } from "@/components/photo";
import { PressScale } from "@/components/press-scale";
import { T } from "@/components/screen-text";
import { haptic } from "@/lib/haptics";
import { elevationStyle, useTheme } from "@/theme/theme";
import { layout, radius, size, space } from "@/theme/tokens";

type Props = {
  title: string;
  /** One short line about what happens ("GPS", "Log sets"). */
  caption?: string;
  /** A photograph filling the tile; the words sit on a dark scrim at the bottom. */
  image?: ImageSourcePropType;
  /** A small figure doing the activity, in an accent disc above the title (instead of a photo). */
  symbol?: SFSymbol;
  onPress: () => void;
  accessibilityLabel?: string;
  accessibilityHint?: string;
};

// A large tappable card for a grid of choices that start something (the activity picker). Lay tiles
// out in a Grid so they share the width. With a photo it becomes a picture card: the activity in the
// display face over the image.
export function Tile({ title, caption, image, symbol, onPress, accessibilityLabel, accessibilityHint }: Props) {
  const t = useTheme();
  return (
    <PressScale
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityHint={accessibilityHint}
      onPress={() => {
        haptic.tap();
        onPress();
      }}
      style={({ pressed }) => [
        styles.tile,
        image ? styles.photoTile : null,
        { backgroundColor: pressed ? t.color.surfacePressed : t.color.surface },
        elevationStyle(t.elevation.raised, t.color),
      ]}
    >
      {image ? (
        <>
          <Image source={image} style={StyleSheet.absoluteFill} resizeMode="cover" accessibilityIgnoresInvertColors />
          <Scrim from={0.25} strength={0.85} />
          <View style={styles.photoText}>
            <T variant="title" style={styles.onPhoto} numberOfLines={1}>
              {title}
            </T>
            {caption ? (
              <T variant="caption" style={styles.onPhotoMuted} numberOfLines={2}>
                {caption}
              </T>
            ) : null}
          </View>
        </>
      ) : (
        <>
          {symbol ? (
            <View style={[styles.symbol, { backgroundColor: t.color.accentSoft }]}>
              <Icon name={symbol} size={28} color={t.color.accentText} />
            </View>
          ) : null}
          <T variant="headline">{title}</T>
          {caption ? (
            <T variant="small" tone="textMuted">
              {caption}
            </T>
          ) : null}
        </>
      )}
    </PressScale>
  );
}

const styles = StyleSheet.create({
  tile: {
    // Two per row in a Grid: each takes just under half, and the gap fills the rest.
    flexBasis: "45%",
    flexGrow: 1,
    minHeight: size.tile,
    borderRadius: radius.tile,
    borderCurve: "continuous",
    padding: layout.cardPadding - space.xs,
    justifyContent: "space-between",
    gap: space.sm,
  },
  photoTile: { minHeight: 168, overflow: "hidden", justifyContent: "flex-end", padding: space.md },
  photoText: { gap: 2 },
  symbol: { width: 52, height: 52, borderRadius: radius.pill, alignItems: "center", justifyContent: "center" },
  onPhoto: { color: "#FFFFFF" },
  onPhotoMuted: { color: "rgba(255,255,255,0.82)" },
});
