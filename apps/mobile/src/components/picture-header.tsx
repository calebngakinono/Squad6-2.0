import { Stack, useIsFocused, useNavigation, type NativeStackNavigationOptions, type NativeStackNavigationProp } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useRef, useState } from "react";
import { Platform, StyleSheet, View, type LayoutChangeEvent, type NativeScrollEvent, type NativeSyntheticEvent } from "react-native";
import Animated, { useAnimatedStyle, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme, type Theme } from "@/theme/theme";
import { motion, palette, space } from "@/theme/tokens";
import { Fade } from "./fade";

const NAV = 44;

/**
 * How the header of a page that opens with a picture follows the scrolling. It is clear while only the picture passes under it,
 * closes before words would, and has room for the page's name once the large one has gone by.
 *
 * `clear`: how far the page scrolls until then, where that is known. Otherwise `onWords` finds out.
 */
export function usePictureHeader(clear?: number) {
  const top = useSafeAreaInsets().top + NAV;
  const words = useRef({ from: Infinity, to: Infinity });
  const [passed, setPassed] = useState<"picture" | "words" | "all">("picture");
  return {
    /** How far down it reaches. */
    top,
    closed: passed !== "picture",
    named: passed === "all",
    /** For the view around the first words. Its parent has to begin at the very top of the page. */
    onWords: ({ nativeEvent: { layout } }: LayoutChangeEvent) => {
      words.current = { from: layout.y, to: layout.y + layout.height };
    },
    onScroll: ({ nativeEvent: { contentOffset } }: NativeSyntheticEvent<NativeScrollEvent>) => {
      const edge = contentOffset.y + top;
      setPassed(edge > words.current.to ? "all" : edge > (clear === undefined ? words.current.from : clear + top) ? "words" : "picture");
    },
  };
}

/**
 * For the page under it. iOS 26 blurs what passes under a header, unless it has told the list below not to. It only tells the
 * list that is there when the setting changes, so a page that took another one's place in the same route asks again as soon as
 * its own is up.
 */
export function useClearTop(picture: boolean) {
  const navigation = useNavigation();
  useEffect(() => {
    if (!picture || Platform.OS !== "ios") return;
    const timer = setTimeout(() => navigation.setOptions({ scrollEdgeEffects: { top: "hidden", left: "hidden" } }), 0);
    return () => clearTimeout(timer);
  }, [picture, navigation]);
}

/** That header, and the clock and battery over it. `Screen` has to know as well (`header="picture"`), and `FeedList` (`picture`). */
export function PictureHeader({ closed, ...options }: { closed: boolean } & Pick<NativeStackNavigationOptions, "title" | "headerTitle" | "headerTitleAlign" | "headerRight">) {
  const t = useTheme();
  const inSight = useInSight();
  return (
    <>
      <Stack.Screen options={{ ...over(t, closed), title: "", headerTitle: undefined, headerRight: undefined, ...options }} />
      {inSight ? <StatusBar style={closed && t.mode === "light" ? "dark" : "light"} /> : null}
    </>
  );
}

function over(t: Theme, closed: boolean) {
  const { fontFamily, fontSize, fontWeight } = t.text("heading");
  const text = closed ? t.color.text : palette.field.text;
  return {
    headerShown: true,
    headerTransparent: true,
    headerStyle: { backgroundColor: "transparent" },
    headerBackground: () => <Ground closed={closed} />,
    headerTintColor: text,
    headerTitleStyle: { color: text, fontFamily, fontSize, fontWeight },
    headerUserInterfaceStyle: closed && t.mode === "light" ? "light" : "dark",
    // iOS 26 blurs what passes under a header, with a hard edge right across the picture.
    scrollEdgeEffects: { top: "hidden" },
  } as const;
}

/** What closes it: the page's own ground, softly in both directions, fading out below its buttons. */
function Ground({ closed }: { closed: boolean }) {
  const { color } = useTheme();
  const shown = useAnimatedStyle(() => ({ opacity: withTiming(closed ? 1 : 0, { duration: motion.duration.fast }) }));
  return (
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, shown]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View style={[styles.solid, { backgroundColor: color.background }]} />
      <View style={styles.edge}>
        <Fade color={color.background} solid="top" />
      </View>
    </Animated.View>
  );
}

/** An ordinary header again, on a route that had a picture at its top before: what a screen sets stays until it is set back. */
export function plainHeader(t: Theme) {
  return {
    ...over(t, true),
    headerTransparent: false,
    headerStyle: { backgroundColor: t.color.background },
    headerBackground: undefined,
    scrollEdgeEffects: { top: "automatic" },
    headerTitle: undefined,
    headerRight: undefined,
  } as const;
}

/** A screen stays mounted under the next one. A page hides it and has its own ground, but a sheet on an iPhone leaves its top in sight. */
function useInSight() {
  const navigation = useNavigation<NativeStackNavigationProp<Record<string, undefined>>>();
  const focused = useIsFocused();
  const [hidden, setHidden] = useState(!focused);
  // iOS says so when a page comes over this one, and nothing when a sheet does.
  useEffect(() => navigation.addListener("transitionStart", (e) => setHidden(e.data.closing)), [navigation]);
  return focused || (Platform.OS === "ios" && !hidden);
}

const styles = StyleSheet.create({
  solid: { flex: 1 },
  edge: { height: space.inset },
});
