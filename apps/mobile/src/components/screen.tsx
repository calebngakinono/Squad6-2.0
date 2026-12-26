import { useNavigation } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { createContext, useContext, useEffect, useId, useRef, type ComponentRef, type ReactElement, type ReactNode } from "react";
import {
  Platform,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type RefreshControlProps,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import { useKeyboard } from "@/lib/keyboard";
import { tabBottomInset } from "@/theme/tabs";
import { useTheme } from "@/theme/theme";
import { layout, space } from "@/theme/tokens";

type Part = ComponentRef<typeof View>;
type InSight = { field: (field: Part | null) => void; part: (part: Part | null) => void };
const InSightContext = createContext<InSight>({ field: () => {}, part: () => {} });

/** For a field to call when it gets focus or changes height: the screen keeps its label, input and message in sight. */
export const useKeepInView = () => useContext(InSightContext).field;

/** For a part to call when it opens or grows: the screen scrolls just far enough to show it, or to its top if it is taller. */
export const useReveal = () => useContext(InSightContext).part;

type Props = {
  children: ReactNode;
  /**
   * Pinned to the bottom, above the home indicator and the keyboard: the screen's primary action(s),
   * where a thumb reaches them. Usually one or two Buttons.
   */
  footer?: ReactNode;
  /**
   * Default true: it stays above the keyboard, to save or send what is being typed. False for an action about something
   * else, like starting a workout while a weight is being changed. That one would jump to where the finger just was, so it
   * leaves until the keyboard closes.
   */
  footerWhileTyping?: boolean;
  /**
   * Set when the screen shows the native navigation header, which already covers the top inset. "picture": the header
   * floats over a picture the content starts with, right from the top edge (theme/navigation pictureHeader).
   */
  header?: boolean | "picture";
  /** Default true. Set false for screens that manage their own list (FlatList) or must not scroll. */
  scroll?: boolean;
  /** Pauses scrolling without changing the layout (e.g. while dragging a row). Default true. */
  scrollEnabled?: boolean;
  /** Pull-to-refresh, for scrolling screens. */
  refreshControl?: ReactElement<RefreshControlProps>;
  /** Extra styles for the content area (it already has the gutter and section gap). */
  contentStyle?: StyleProp<ViewStyle>;
  /** On a tab screen: keep the last row or pinned actions above the floating tab bar. */
  aboveTabBar?: boolean;
  /** For scrolling screens that react to how far down they are (Home turns the status bar dark past its header). */
  onScroll?: (event: NativeSyntheticEvent<NativeScrollEvent>) => void;
  /**
   * Parts can come in later, above what is being read already. From this child on, the first one in sight stays where it is
   * then. Counts views, so the ones before it must not be layout only (`collapsable={false}`).
   */
  steadyFrom?: number;
  /** For a screen that shows one step after another: a new value starts at the top again. */
  page?: string;
  testID?: string;
};

/** How far above a pinned area the content fades out: the room the last row keeps from it, so that one never fades. */
const FADE = layout.gutter;

// The frame of every screen: background, safe areas, scrolling, keyboard avoidance and a bottom
// action area.
export function Screen({ children, footer: pinned, footerWhileTyping = true, header = false, scroll = true, scrollEnabled = true, refreshControl, contentStyle, aboveTabBar = false, onScroll, steadyFrom, page, testID }: Props) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const keyboard = useKeyboard();
  const footer = footerWhileTyping || !keyboard.open ? pinned : null;
  const scroller = useRef<ComponentRef<typeof ScrollView>>(null);
  const typingIn = useRef<Part | null>(null);
  useEffect(() => {
    if (page !== undefined) scroller.current?.scrollTo({ y: 0, animated: false });
  }, [page]);
  // On iOS the keyboard lifts the footer. UIKit can still consider
  // a field behind that footer visible. Measure the actual scroll viewport after
  // it resizes and when focus moves between fields with the keyboard already up.
  const revealField = Platform.OS === "ios" && pinned && scrollEnabled ? () => {
    requestAnimationFrame(() => {
      const view = scroller.current?.getNativeScrollRef();
      const input = TextInput.State.currentlyFocusedInput();
      if (!view || !input || !view.contains(input)) return;
      const bounds = view.getBoundingClientRect();
      const fits = (box: DOMRect | undefined) => box && box.height + space.sm + FADE <= bounds.height;
      // The whole field if there is room, so an error under the input is not left behind the footer.
      const whole = typingIn.current?.contains(input) ? typingIn.current.getBoundingClientRect() : undefined;
      const field = whole && fits(whole) ? whole : input.getBoundingClientRect();
      if (!fits(field)) return;
      const below = field.bottom + FADE - bounds.bottom;
      const above = field.top - space.sm - bounds.top;
      const delta = Math.max(0, below) + Math.min(0, above);
      if (Math.abs(delta) >= 1) scroller.current?.scrollTo({ y: Math.max(0, view.scrollTop + delta), animated: false });
    });
  } : undefined;
  const inSight: InSight = {
    field: (field) => {
      typingIn.current = field;
      revealField?.();
    },
    part: (part) => {
      requestAnimationFrame(() => {
        const view = scroller.current?.getNativeScrollRef();
        if (!view || !part || !view.contains(part)) return;
        const bounds = view.getBoundingClientRect();
        const box = part.getBoundingClientRect();
        const above = box.top - space.sm - bounds.top;
        const below = box.bottom + (footer ? FADE : space.sm) - bounds.bottom;
        const delta = above < 0 ? above : Math.max(0, Math.min(above, below));
        if (Math.abs(delta) >= 1) scroller.current?.scrollTo({ y: Math.max(0, view.scrollTop + delta) });
      });
    },
  };
  // iOS 26 blurs what passes under a header, unless it has told the list below not to. It only tells the list that is there when
  // the setting changes, so a page that took another one's place in the same route asks again as soon as its own is up.
  const navigation = useNavigation();
  useEffect(() => {
    if (header !== "picture" || Platform.OS !== "ios") return;
    const timer = setTimeout(() => navigation.setOptions({ scrollEdgeEffects: { top: "hidden", left: "hidden" } }), 0);
    return () => clearTimeout(timer);
  }, [header, navigation]);
  const bottom = tabBottomInset(insets.bottom, Platform.OS, aboveTabBar);
  const footerBottom = Math.max(bottom, space.md) + (aboveTabBar ? layout.tabGap : 0);
  // The keyboard covers the home indicator, so the footer gives up the room it keeps for it.
  const lift = Math.max(0, keyboard.height - (footer ? footerBottom - space.md : 0));
  const content: StyleProp<ViewStyle> = [
    styles.content,
    {
      paddingTop: header === "picture" ? 0 : header ? layout.gutter : insets.top + space.md,
      // Without a footer the content itself has to clear the home indicator.
      paddingBottom: footer ? layout.gutter : bottom + layout.gutter,
      paddingLeft: insets.left + layout.gutter,
      paddingRight: insets.right + layout.gutter,
    },
    contentStyle,
  ];

  return (
    <View
      testID={testID}
      // React Native would draw this background as a view of its own in front of the scroll view, and the header then
      // doesn't find the one to stop blurring.
      collapsable={header === "picture" ? false : undefined}
      style={[styles.fill, { backgroundColor: t.color.background, paddingBottom: lift }]}
    >
      {scroll ? (
        <ScrollView
          ref={scroller}
          onLayout={revealField}
          onFocus={revealField}
          style={styles.fill}
          contentContainerStyle={content}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
          refreshControl={refreshControl}
          scrollEnabled={scrollEnabled}
          onScroll={onScroll}
          scrollEventThrottle={onScroll ? 32 : undefined}
          maintainVisibleContentPosition={steadyFrom === undefined ? undefined : { minIndexForVisible: steadyFrom }}
        >
          <InSightContext value={inSight}>{children}</InSightContext>
        </ScrollView>
      ) : (
        <View style={[styles.fill, content]}>{children}</View>
      )}
      {/* On the floodlit field the clock and battery are white; elsewhere they follow the appearance. */}
      {/* Tab screens set it on focus instead: a tab stays mounted while another tab shows. */}
      {t.mode === "field" && !aboveTabBar ? <StatusBar style="light" /> : null}
      {footer ? (
        <View
          style={[
            styles.footer,
            {
              backgroundColor: t.color.background,
              paddingBottom: footerBottom,
              paddingLeft: insets.left + layout.gutter,
              paddingRight: insets.right + layout.gutter,
            },
          ]}
        >
          {scroll ? <Fade color={t.color.background} /> : null}
          {footer}
        </View>
      ) : null}
    </View>
  );
}

/** Lets what scrolls out below fade away, so no line of text is cut in half above a pinned button. */
function Fade({ color }: { color: string }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  return (
    // A view of its own: a width in percent would leave out the footer's side padding.
    <View pointerEvents="none" style={styles.fade} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Svg width="100%" height="100%" viewBox="0 0 1 1" preserveAspectRatio="none">
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={color} stopOpacity={0} />
            <Stop offset="1" stopColor={color} />
          </LinearGradient>
        </Defs>
        <Rect width={1} height={1} fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: { flexGrow: 1, gap: layout.sectionGap },
  footer: { gap: space.sm, paddingTop: space.md },
  fade: { position: "absolute", left: 0, right: 0, top: -FADE, height: FADE },
});
