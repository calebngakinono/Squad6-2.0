import { useId, type ReactNode } from "react";
import { StyleSheet, View, type LayoutChangeEvent } from "react-native";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import { SeasonArt } from "@/components/season-art";
import { seasonPrint } from "@/theme/seasons";
import { Field } from "@/theme/theme";
import { layout, palette, space } from "@/theme/tokens";

type Props = {
  /** Whose print: the season something happened in ("2027-winter"). Only the ground until it is known. */
  season: string | null;
  /** How tall the picture is, from its very top. */
  tall: number;
  /** How far down a header lies over it. The words stay clear of it, and the sky is darker behind its buttons and title. */
  header?: number;
  /** The words at its foot. */
  children: ReactNode;
  /** Where they are, for the header over it (components/picture-header). */
  onWords?: (event: LayoutChangeEvent) => void;
};

// A season's print from edge to edge with a few words standing in its foreground: the top of a screen, or the place in
// a long list where a season begins. On the navy field in light appearance too.
export function SeasonScene({ season, tall, header = 0, children, onWords }: Props) {
  const sky = `sky${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  return (
    <Field>
      <View style={[styles.scene, { minHeight: tall, paddingTop: header }]}>
        {season ? (
          <View style={[styles.print, { height: tall }]}>
            <SeasonArt print={seasonPrint(season)} />
            {header > 0 ? (
              <Svg width="100%" height={header + space.lg} style={styles.sky}>
                <Defs>
                  <LinearGradient id={sky} x1="0" y1="0" x2="0" y2="1">
                    <Stop offset="0" stopColor={INK} stopOpacity={0.8} />
                    <Stop offset="0.6" stopColor={INK} stopOpacity={0.5} />
                    <Stop offset="1" stopColor={INK} stopOpacity={0} />
                  </LinearGradient>
                </Defs>
                <Rect width="100%" height="100%" fill={`url(#${sky})`} />
              </Svg>
            ) : null}
          </View>
        ) : null}
        <View onLayout={onWords}>{children}</View>
      </View>
    </Field>
  );
}

const INK = palette.field.background;

const styles = StyleSheet.create({
  sky: { position: "absolute", top: 0, left: 0, right: 0 },
  scene: { justifyContent: "flex-end", backgroundColor: INK, paddingHorizontal: layout.gutter, paddingBottom: space.md },
  // Words that need more room than the picture push its ground down, not the picture up.
  print: { position: "absolute", top: 0, left: 0, right: 0 },
});
