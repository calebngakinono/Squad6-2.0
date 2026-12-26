import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { PressScale } from "@/components/press-scale";
import { T } from "@/components/screen-text";
import { useTheme } from "@/theme/theme";
import { minTouch, radius, space, state } from "@/theme/tokens";

type Props = {
  picture: ReactNode;
  title: string;
  /** What was said last. */
  preview: string;
  /** When that was: "3:05 PM", "Tue". */
  when?: string;
  /** How many messages are new. */
  unread: number;
  onPress: () => void;
};

/** One conversation in a list: who it is with, what was said last, and how much of it is new. */
export function MessageRow({ picture, title, preview, when, unread, onPress }: Props) {
  const { color } = useTheme();
  const fresh = unread > 0;
  return (
    <PressScale
      accessibilityRole="button"
      accessibilityLabel={[title, preview, when, fresh && `${unread} unread`].filter(Boolean).join(". ")}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && { opacity: state.pressedOpacity }]}
    >
      {picture}
      <View style={styles.words}>
        <View style={styles.line}>
          <T variant="headline" numberOfLines={1} style={styles.rest}>
            {title}
          </T>
          {when ? (
            <T variant="caption" tone={fresh ? "accent" : "textMuted"}>
              {when}
            </T>
          ) : null}
        </View>
        <View style={styles.line}>
          <T variant="small" tone={fresh ? "text" : "textMuted"} numberOfLines={1} style={styles.rest}>
            {preview}
          </T>
          {fresh ? (
            <View style={[styles.count, { backgroundColor: color.accent }]}>
              <T variant="caption" tone="onAccent" numeric>
                {unread > 99 ? "99+" : String(unread)}
              </T>
            </View>
          ) : null}
        </View>
      </View>
    </PressScale>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: space.md, minHeight: minTouch + space.md, paddingVertical: space.sm },
  words: { flex: 1, gap: space.xxs },
  line: { flexDirection: "row", alignItems: "center", gap: space.sm },
  rest: { flex: 1 },
  count: { minWidth: 22, minHeight: 22, borderRadius: radius.pill, paddingHorizontal: 6, alignItems: "center", justifyContent: "center" },
});
