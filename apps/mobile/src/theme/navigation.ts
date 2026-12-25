import type { ComponentProps } from "react";
import type { Stack } from "expo-router";
import { useTheme } from "./theme";

type StackOptions = NonNullable<ComponentProps<typeof Stack>["screenOptions"]>;

/**
 * The native header look for every Stack (the root one and the one inside each tab): theme ground,
 * theme back arrow, Barlow Condensed title, no shadow. Headers are off unless a screen turns them on.
 */
export function useStackOptions(): StackOptions {
  const t = useTheme();
  return {
    headerShown: false,
    headerStyle: { backgroundColor: t.color.background },
    // Keep header controls neutral so mint identifies the selected tab.
    headerTintColor: t.color.text,
    // Titles in condensed caps, the same voice as section headings.
    headerTitleStyle: {
      color: t.color.text,
      fontFamily: t.text("heading").fontFamily,
      fontSize: t.text("heading").fontSize,
      fontWeight: t.text("heading").fontWeight,
    },
    headerShadowVisible: false,
    // Back arrow only: the previous screen's title next to it crowds the centered title.
    headerBackButtonDisplayMode: "minimal",
    contentStyle: { backgroundColor: t.color.background },
  };
}
