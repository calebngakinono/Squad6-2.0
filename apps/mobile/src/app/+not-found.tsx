import { localDateIn, seasonOf } from "@squad-six/shared";
import { router } from "expo-router";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button } from "@/components/button";
import { Screen } from "@/components/screen";
import { T } from "@/components/screen-text";
import { SeasonArt } from "@/components/season-art";
import { seasonPrint } from "@/theme/seasons";
import { Field } from "@/theme/theme";
import { layout, space } from "@/theme/tokens";

// A link that leads nowhere: too old, or cut short when it was copied. Without this file the router shows its
// own "Unmatched Route" page.
export default function NotFoundScreen() {
  const insets = useSafeAreaInsets();
  const season = seasonOf(localDateIn(Intl.DateTimeFormat().resolvedOptions().timeZone));
  return (
    <Field>
      <Screen contentStyle={styles.content} footer={<Button label="Go to Home" onPress={() => router.dismissTo("/")} />}>
        {/* The picture takes the height the words leave, so larger text never runs over it. */}
        <View style={[styles.art, { marginTop: -(insets.top + space.md) }]}>
          <View style={styles.crop}>
            <SeasonArt print={seasonPrint(season.id)} />
          </View>
        </View>
        <View style={styles.words}>
          <T variant="workoutTitle" accessibilityRole="header">
            Wrong turn
          </T>
          <T tone="textSecondary">This link doesn’t lead anywhere. It may be old, or part of it may be missing.</T>
        </View>
      </Screen>
    </Field>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1 },
  art: { flex: 1, minHeight: 160, marginHorizontal: -layout.gutter },
  // Wider than the screen on the left: a crop this tall would otherwise lose the sun.
  crop: { position: "absolute", top: 0, bottom: 0, right: 0, left: "-40%" },
  words: { gap: space.sm, paddingBottom: layout.gutter },
});
