import { StatusBar } from "expo-status-bar";
import { useContext, useRef, type ComponentRef, type ReactElement, type ReactNode } from "react";
import {
  KeyboardAvoidingView,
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
import { HeaderHeightContext } from "expo-router/react-navigation";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { tabBottomInset } from "@/theme/tabs";
import { useTheme } from "@/theme/theme";
import { layout, space } from "@/theme/tokens";

type Props = {
  children: ReactNode;
  /**
   * Pinned to the bottom, above the home indicator and the keyboard: the screen's primary action(s),
   * where a thumb reaches them. Usually one or two Buttons.
   */
  footer?: ReactNode;
  /** Set when the screen shows the native navigation header, which already covers the top inset. */
  header?: boolean;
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
  testID?: string;
};

// The frame of every screen: background, safe areas, scrolling, keyboard avoidance and a bottom
// action area.
export function Screen({ children, footer, header = false, scroll = true, scrollEnabled = true, refreshControl, contentStyle, aboveTabBar = false, onScroll, testID }: Props) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  // Undefined outside a navigator. Under a native header the keyboard offset must include it.
  const headerHeight = useContext(HeaderHeightContext) ?? 0;
  const scroller = useRef<ComponentRef<typeof ScrollView>>(null);
  // On iOS the keyboard avoidance view lifts the footer. UIKit can still consider
  // a field behind that footer visible. Measure the actual scroll viewport after
  // it resizes and when focus moves between fields with the keyboard already up.
  const revealField = Platform.OS === "ios" && footer && scrollEnabled ? () => {
    requestAnimationFrame(() => {
      const view = scroller.current?.getNativeScrollRef();
      const input = TextInput.State.currentlyFocusedInput();
      if (!view || !input || !view.contains(input)) return;
      const bounds = view.getBoundingClientRect();
      const field = input.getBoundingClientRect();
      if (field.height + 2 * space.sm > bounds.height) return;
      const below = field.bottom + space.sm - bounds.bottom;
      const above = field.top - space.sm - bounds.top;
      const delta = Math.max(0, below) + Math.min(0, above);
      if (Math.abs(delta) >= 1) scroller.current?.scrollTo({ y: Math.max(0, view.scrollTop + delta), animated: false });
    });
  } : undefined;
  const bottom = tabBottomInset(insets.bottom, Platform.OS, aboveTabBar);
  const content: StyleProp<ViewStyle> = [
    styles.content,
    {
      paddingTop: header ? layout.gutter : insets.top + space.md,
      // Without a footer the content itself has to clear the home indicator.
      paddingBottom: footer ? layout.gutter : bottom + layout.gutter,
      paddingLeft: insets.left + layout.gutter,
      paddingRight: insets.right + layout.gutter,
    },
    contentStyle,
  ];

  return (
    <KeyboardAvoidingView
      testID={testID}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      keyboardVerticalOffset={header ? headerHeight : 0}
      style={[styles.fill, { backgroundColor: t.color.background }]}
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
        >
          {children}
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
              paddingBottom: Math.max(bottom, space.md) + (aboveTabBar ? layout.tabGap : 0),
              paddingLeft: insets.left + layout.gutter,
              paddingRight: insets.right + layout.gutter,
            },
          ]}
        >
          {footer}
        </View>
      ) : null}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: { flexGrow: 1, gap: layout.sectionGap },
  footer: { gap: space.sm, paddingTop: space.md },
});
