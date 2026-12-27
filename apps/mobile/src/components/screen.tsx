import { StatusBar } from "expo-status-bar";
import { useEffect, useRef, type ComponentRef, type ReactElement, type ReactNode } from "react";
import {
  Platform,
  ScrollView,
  StyleSheet,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type RefreshControlProps,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useKeyboard } from "@/lib/keyboard";
import { useTheme } from "@/theme/theme";
import { layout, space } from "@/theme/tokens";
import { useAboveTabs } from "./above-tabs";
import { Fade } from "./fade";
import { FADE, InSightContext, useInSight } from "./in-sight";
import { AbovePicture, useClearTop } from "./picture-header";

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
   * floats over a picture the content starts with, right from the top edge (components/picture-header).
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

// The frame of every screen: background, safe areas, scrolling, keyboard avoidance and a bottom
// action area.
export function Screen({ children, footer: pinned, footerWhileTyping = true, header = false, scroll = true, scrollEnabled = true, refreshControl, contentStyle, aboveTabBar = false, onScroll, steadyFrom, page, testID }: Props) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const keyboard = useKeyboard();
  const footer = footerWhileTyping || !keyboard.open ? pinned : null;
  const scroller = useRef<ComponentRef<typeof ScrollView>>(null);
  const { context, follows } = useInSight(scroller, { footer: !!footer, fields: Platform.OS === "ios" && !!pinned && scrollEnabled });
  useEffect(() => {
    if (page !== undefined) scroller.current?.scrollTo({ y: 0, animated: false });
  }, [page]);
  useClearTop(header === "picture");
  const { bottom, bar } = useAboveTabs(aboveTabBar);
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
          {...follows}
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
          <InSightContext value={context}>{children}</InSightContext>
          {/* Last, because `steadyFrom` counts the children. */}
          {header === "picture" ? <AbovePicture refreshing={refreshControl?.props.refreshing} /> : null}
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
          {scroll ? (
            <View pointerEvents="none" style={styles.fade} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
              <Fade color={t.color.background} solid="bottom" />
            </View>
          ) : null}
          {footer}
        </View>
      ) : null}
      {bar}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: { flexGrow: 1, gap: layout.sectionGap },
  footer: { gap: space.sm, paddingTop: space.md },
  fade: { position: "absolute", left: 0, right: 0, top: -FADE, height: FADE },
});
