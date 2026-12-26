import { StyleSheet, View } from "react-native";
import { T } from "@/components/screen-text";
import { space } from "@/theme/tokens";
import type { doorWords } from "./joining";

/** Where somebody stands with a squad, when its door isn't simply open. */
export function DoorWords({ title, text }: ReturnType<typeof doorWords>) {
  return (
    <View style={styles.words} accessibilityLiveRegion="polite">
      <T variant="heading" accessibilityRole="header">
        {title}
      </T>
      <T tone="textSecondary">{text}</T>
    </View>
  );
}

const styles = StyleSheet.create({ words: { gap: space.xs } });
