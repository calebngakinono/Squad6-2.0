import type { SeasonType } from "@squad-six/shared";
import type { ReactNode } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { useSharedValue } from "react-native-reanimated";
import type { Ink } from "@/components/scenery";
import type { Climb } from "@/features/workout/mountains";
import { Sunrise } from "@/features/workout/sunrise";
import { Field } from "@/theme/theme";
import { layout, palette, space } from "@/theme/tokens";
import { Posted } from "./posted";

/** Down to the ground the words stand on, as a share of the width. */
const GROUND = 0.56;
/** How much of the sky stays free over the highest mountain. */
const SKY = 0.17;
/** Of the drawing's ground this much lies behind the words. */
const CUT = 14;

type Props = {
  season: SeasonType;
  climbs: readonly Climb[];
  /** Struck in a metal at night, in place of the morning. */
  metal?: Ink;
  /** What all of it says, for a screen reader. */
  label: string;
  /** In the feed it opens the post. */
  onPress?: () => void;
  /** The words, on the ground in front. */
  children: ReactNode;
};

// Mountains of somebody's own in a post, from edge to edge like a photo: those of a workout in the morning, or the one of a
// level at night. The same drawing as in the workout itself (features/workout/sunrise.tsx), and it stands still.
export function PostedRange({ season, climbs, metal, label, onPress, children }: Props) {
  const { width } = useWindowDimensions();
  const up = useSharedValue(metal ? 0 : 1);
  const ground = Math.round(width * GROUND);
  return (
    <Field>
      <Posted label={label} onPress={onPress} style={[styles.post, { paddingTop: ground }]}>
        <View style={[styles.picture, { height: ground + CUT }]}>
          <Sunrise width={width} height={ground + CUT} top={0} figure={Math.round(width * SKY)} climbs={climbs} season={season} up={up} metal={metal} />
        </View>
        <View style={styles.words}>{children}</View>
      </Posted>
    </Field>
  );
}

const styles = StyleSheet.create({
  post: { backgroundColor: palette.field.background, paddingBottom: space.inset },
  picture: { position: "absolute", top: 0, left: 0, right: 0, overflow: "hidden" },
  words: { paddingHorizontal: layout.gutter, gap: space.xxs },
});
