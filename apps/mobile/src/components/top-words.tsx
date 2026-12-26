import type { ReactNode } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { layout, space } from "@/theme/tokens";
import { T } from "./screen-text";

type Props = {
  /** Null while nothing is known yet. */
  title: string | null;
  /** Under it: how it is going. */
  line: string | null;
  /** Under that, quieter. */
  place?: string;
  /** Somebody is typing the title: it stays on one line, so that nothing below it moves. */
  typing?: boolean;
  /** Beside them, level with the capitals. */
  children?: ReactNode;
};

/** The words on the picture that a page opens with. */
export function TopWords({ title, line, place, typing = false, children }: Props) {
  const { width, fontScale } = useWindowDimensions();
  const compact = (title?.length ?? 0) > 20 || width < layout.compactWidth || fontScale > layout.largeText;
  return (
    <View style={styles.words}>
      <View style={styles.text}>
        {title ? (
          <T
            variant={compact && !typing ? "workoutCompact" : "workoutTitle"}
            accessibilityRole="header"
            {...(typing && { numberOfLines: 1, adjustsFontSizeToFit: true, minimumFontScale: 0.4 })}
          >
            {title}
          </T>
        ) : null}
        {line ? <T variant="headline">{line}</T> : null}
        {place ? <T tone="textSecondary">{place}</T> : null}
      </View>
      {children ? <View style={styles.beside}>{children}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  // Room for a title and its line from the start, so what follows doesn't move when they arrive.
  words: { flexDirection: "row", gap: space.md, minHeight: 88, paddingHorizontal: layout.gutter, paddingBottom: space.md },
  text: { flex: 1, gap: space.xs },
  beside: { paddingTop: space.sm },
});
