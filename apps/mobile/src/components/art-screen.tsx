import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Screen } from "@/components/screen";
import { T } from "@/components/screen-text";
import { SeasonArt } from "@/components/season-art";
import { currentSeason } from "@/lib/today";
import { seasonPrint } from "@/theme/seasons";
import { Field } from "@/theme/theme";
import { layout, space } from "@/theme/tokens";

type Props = {
  title: string;
  body?: ReactNode;
  /** What to do here, within reach of a thumb. */
  footer: ReactNode;
  children?: ReactNode;
};

// The doors of the app: this season's print, a few words under it, and what to do at the foot of the screen.
// Always on the navy field, in light appearance too.
export function ArtScreen({ title, body, footer, children }: Props) {
  const insets = useSafeAreaInsets();
  return (
    <Field>
      <Screen contentStyle={styles.content} footer={footer}>
        {/* The picture takes the height the words leave, so larger text never runs over it. */}
        <View style={[styles.art, { marginTop: -(insets.top + space.md) }]}>
          <View style={styles.crop}>
            <SeasonArt print={seasonPrint(currentSeason().id)} />
          </View>
        </View>
        <View style={styles.words}>
          <T variant="workoutTitle" accessibilityRole="header">
            {title}
          </T>
          {typeof body === "string" ? <T tone="textSecondary">{body}</T> : body}
        </View>
        {children}
      </Screen>
    </Field>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, gap: 0, paddingBottom: space.sm },
  art: { flex: 1, minHeight: 160, marginHorizontal: -layout.gutter },
  // Every print has its sun seven tenths across. Reaching past the left edge keeps it in a tall crop.
  crop: { position: "absolute", top: 0, bottom: 0, right: 0, left: "-40%" },
  words: { gap: space.sm },
});
