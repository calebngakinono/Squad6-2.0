import { Children, type ReactNode } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { layout, space } from "@/theme/tokens";

// Two (at most three) Buttons side by side, sharing the width equally. Use it where a pair of
// actions belong together (Pause | Finish, Decline | Approve) so they take one row of thumb space.
// Large words get the width they need instead, or the longer one would break over two lines.
export function ButtonRow({ children }: { children: ReactNode }) {
  const large = useWindowDimensions().fontScale > layout.largeText;
  return (
    <View style={styles.row}>
      {Children.toArray(children).map((child, i) => (
        <View key={i} style={large ? styles.fitted : styles.cell}>
          {child}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: space.sm },
  cell: { flex: 1 },
  fitted: { flexGrow: 1, flexShrink: 1 },
});
