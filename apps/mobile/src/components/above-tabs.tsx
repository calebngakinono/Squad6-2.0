import { createContext, useContext, type ReactNode } from "react";
import { Platform, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { tabBottomInset } from "@/theme/tabs";
import { elevationStyle, useTheme } from "@/theme/theme";
import { layout, minTouch, radius, space } from "@/theme/tokens";

/** The bar itself, and the gap between it and the tab bar: what iOS 26 gives it, and the same where the app draws it. */
const HEIGHT = minTouch;
const ROOM = HEIGHT + space.sm;
/** iOS 26 has a place of its own above its floating tab bar. Older ones and Android draw it here. */
export const systemDraws = Platform.OS === "ios" && Number.parseInt(String(Platform.Version), 10) >= 26;

const Above = createContext<ReactNode>(null);

/** Around the tabs: a bar that stands above the tab bar of each of them, or null. */
export const AboveTabs = Above.Provider;

/**
 * For a screen in a tab: how much of its bottom is covered by the tab bar and by a bar above that, and that bar, for the end
 * of the screen, where the system doesn't draw it.
 */
export function useAboveTabs(aboveTabBar: boolean): { bottom: number; bar: ReactNode } {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const bar = useContext(Above);
  const bottom = tabBottomInset(insets.bottom, Platform.OS, aboveTabBar, bar ? ROOM : 0);
  if (!aboveTabBar || !bar || systemDraws) return { bottom, bar: null };
  const place = { bottom: bottom - HEIGHT, left: insets.left + layout.gutter, right: insets.right + layout.gutter };
  return {
    bottom,
    bar: (
      <View style={[styles.shadow, elevationStyle(t.elevation.raised, t.color), place]}>
        <View style={[styles.bar, { borderColor: t.color.border }]}>{bar}</View>
      </View>
    ),
  };
}

const styles = StyleSheet.create({
  shadow: { position: "absolute", height: HEIGHT, borderRadius: radius.pill },
  bar: { flex: 1, borderRadius: radius.pill, borderWidth: StyleSheet.hairlineWidth, overflow: "hidden" },
});
