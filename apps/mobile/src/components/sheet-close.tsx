import { router } from "expo-router";
import { Pressable, StyleSheet } from "react-native";
import { T } from "@/components/screen-text";
import { minTouch, space, state } from "@/theme/tokens";

/** The way out in a sheet's header. "Cancel" when something would be given up, "Close" or "Done" when nothing is. */
export function SheetClose({ label = "Cancel" }: { label?: string }) {
  return (
    <Pressable accessibilityRole="button" onPress={() => router.back()} hitSlop={space.sm} style={({ pressed }) => [styles.close, pressed && styles.pressed]}>
      <T variant="label">{label}</T>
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
  pressed: { opacity: state.pressedOpacity },
});
