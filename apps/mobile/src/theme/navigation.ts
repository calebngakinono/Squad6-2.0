import type { ComponentProps } from "react";
import { DarkTheme, DefaultTheme, type Stack, type Theme } from "expo-router";
import { useTheme, type Theme as AppTheme } from "./theme";
import { palette } from "./tokens";

type StackOptions = NonNullable<ComponentProps<typeof Stack>["screenOptions"]>;

/** The router paints `ground` behind its screens. Its own light grey showed at their corners in every transition. */
export function useNavigationTheme(ground: string): Theme {
  const base = useTheme().mode === "light" ? DefaultTheme : DarkTheme;
  return { ...base, colors: { ...base.colors, background: ground } };
}

/** The header of a screen that stays on the navy field in light appearance too: only a back button. */
export const fieldHeader = {
  headerShown: true,
  title: "",
  headerTransparent: false,
  headerStyle: { backgroundColor: palette.field.background },
  headerTintColor: palette.field.text,
  headerUserInterfaceStyle: "dark",
  contentStyle: { backgroundColor: palette.field.background },
} as const;

/** The same, floating over a picture that reaches the top of the screen (components/art-screen). */
export const artHeader = { ...fieldHeader, headerTransparent: true, headerStyle: undefined };

/** Over a picture at the top of a scrolling screen: floating on it, then like any other header once it has gone by. */
export function pictureHeader(t: AppTheme, past: boolean) {
  const { fontFamily, fontSize, fontWeight } = t.text("heading");
  const text = past ? t.color.text : palette.field.text;
  return {
    headerShown: true,
    headerTransparent: true,
    headerStyle: { backgroundColor: past ? t.color.background : "transparent" },
    headerTintColor: text,
    headerTitleStyle: { color: text, fontFamily, fontSize, fontWeight },
    headerUserInterfaceStyle: past && t.mode === "light" ? "light" : "dark",
    // iOS 26 blurs what passes under a header, with a hard edge right across the picture.
    scrollEdgeEffects: { top: "hidden" },
  } as const;
}

/** An ordinary header again, on a route that had a picture at its top before: what a screen sets stays until it is set back. */
export function plainHeader(t: AppTheme) {
  return { ...pictureHeader(t, true), headerTransparent: false, scrollEdgeEffects: { top: "automatic" }, headerTitle: undefined, headerRight: undefined } as const;
}

/**
 * The native header look for every Stack (the root one and the one inside each tab): theme ground,
 * theme back arrow and title, no shadow. Headers are off unless a screen turns them on.
 */
export function useStackOptions(): StackOptions {
  const t = useTheme();
  return {
    headerShown: false,
    headerStyle: { backgroundColor: t.color.background },
    // iOS draws the round header buttons light or dark from this. Left out, the router's own theme decides,
    // and that is always light: grey discs with unreadable icons on the dark ground.
    headerUserInterfaceStyle: t.mode === "light" ? "light" : "dark",
    // Keep header controls neutral so mint identifies the selected tab.
    headerTintColor: t.color.text,
    // Titles in the same voice as section headings.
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
