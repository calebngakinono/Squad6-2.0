import { router } from "expo-router";
import { Platform, Pressable, StyleSheet } from "react-native";
import { T } from "@/components/screen-text";
import { useTheme } from "@/theme/theme";
import { minTouch, radius, size, space, state } from "@/theme/tokens";

/** From iOS 26 on, the system puts a capsule behind the buttons in a header. */
const CAPSULE = Platform.OS === "ios" && parseInt(Platform.Version, 10) >= 26;

/**
 * The way out in a sheet's header. "Cancel" when something would be given up, "Close" or "Done" when nothing is. Over a
 * picture it brings its own ground, where the system doesn't.
 */
export function SheetClose({ label = "Cancel", overPicture = false }: { label?: string; overPicture?: boolean }) {
  const t = useTheme();
  const pill = overPicture && !CAPSULE;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.back()}
      hitSlop={space.sm}
      style={({ pressed }) => [styles.close, pill && [styles.pill, { backgroundColor: t.color.board }], pressed && styles.pressed]}
    >
      <T variant="label" tone={pill ? "onBoard" : "text"}>
        {label}
      </T>
    </Pressable>
  );
}

/**
 * A sheet over the tabs, for the root layout. The header is on from the start: turned on later by the screen itself,
 * iOS rebuilds the sheet and leaves out the title and the way out.
 */
export const sheet = { presentation: "modal", headerShown: true, headerLeft: () => <SheetClose /> } as const;

const styles = StyleSheet.create({
  close: { minHeight: minTouch, justifyContent: "center", paddingHorizontal: space.sm },
  pill: { minHeight: size.controlCompact, paddingHorizontal: space.md, borderRadius: radius.pill },
  pressed: { opacity: state.pressedOpacity },
});
