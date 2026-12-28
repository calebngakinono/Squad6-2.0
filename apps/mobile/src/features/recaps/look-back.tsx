import { periodById } from "@squad-six/shared";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { useSharedValue } from "react-native-reanimated";
import { PressScale } from "@/components/press-scale";
import { T } from "@/components/screen-text";
import { seasons } from "@/theme/print-files";
import { CREAM } from "@/theme/prints";
import { Field } from "@/theme/theme";
import { layout, radius, space } from "@/theme/tokens";
import { heightsOf } from "./range";
import { SeasonRange } from "./season-range";
import { calendarOf, type Recap } from "./view";

type Props = {
  recap: Recap;
  /** "31 workouts in 13 weeks" */
  title: string;
  line: string;
  /** What a tap does, in words. */
  action: string;
  onPress: () => void;
};

/** How tall its picture is, where in it the mountains have their feet, and how much sky there is for them under the words, as a share of its width. */
const TALL = 0.67;
const FEET = 0.43;
const ROOM = 0.21;
/** With the words above it, the picture is only the land and its sky. */
const LAND = 0.55;
const SKY = 0.38;

// A season of mine that has ended, on Home until somebody looks back on it: its weeks as mountains in the season's own land, as they
// stand on its page (app/recap.tsx). Very large words have the width of the card, above the picture.
export function LookBack({ recap, title, line, action, onPress }: Props) {
  const window = useWindowDimensions();
  const up = useSharedValue(1);
  const width = Math.min(window.width, layout.maxWidth) - 2 * layout.gutter;
  const above = window.fontScale > layout.largeText;
  const season = periodById(recap.period_id);
  const type = season.seasonType!;
  const words = (
    <View style={above ? styles.above : styles.sky}>
      <T variant="sign" style={styles.cream}>
        {title}
      </T>
      <T variant="small" style={styles.cream}>
        {line}
      </T>
    </View>
  );
  const go = (
    <T variant="button" tone="accent" style={above ? styles.under : styles.ground}>
      {action}
    </T>
  );
  return (
    <Field>
      <PressScale accessibilityRole="button" accessibilityLabel={[title, line, action].join(". ")} onPress={onPress} style={[styles.card, { backgroundColor: seasons[type].ground }]}>
        {above ? words : null}
        <View style={{ height: width * (above ? LAND : TALL) }}>
          <SeasonRange season={type} heights={heightsOf(recap.by_week)} all={calendarOf(season).weeks} width={width} feet={width * FEET} room={width * (above ? SKY : ROOM)} up={up} />
          {above ? null : words}
          {above ? null : go}
        </View>
        {above ? go : null}
      </PressScale>
    </Field>
  );
}

const styles = StyleSheet.create({
  card: { overflow: "hidden", borderRadius: radius.card, borderCurve: "continuous" },
  sky: { padding: space.md, gap: space.xxs },
  ground: { position: "absolute", left: space.md, bottom: space.md },
  above: { padding: space.md, gap: space.xxs },
  under: { padding: space.md },
  cream: { color: CREAM },
});
