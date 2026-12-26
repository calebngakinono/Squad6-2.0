import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { useTheme } from "@/theme/theme";
import { space } from "@/theme/tokens";

/** A part of a page under a thin line, where a card around it would only be one more box. */
export function Ruled({ children, gap }: { children: ReactNode; gap?: number }) {
  const { color } = useTheme();
  return <View style={[styles.part, { borderTopColor: color.border, gap }]}>{children}</View>;
}

const styles = StyleSheet.create({ part: { borderTopWidth: 1, paddingTop: space.sm } });
