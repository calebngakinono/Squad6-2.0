import type { ReactNode } from "react";
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { IconButton } from "@/components/icon-button";
import { T } from "@/components/screen-text";
import { useTheme } from "@/theme/theme";
import { layout, radius, space } from "@/theme/tokens";

// Short, local choices only. Route-backed forms and media keep their native Stack presentations.
export function Sheet({ title, onDismiss, children }: { title: string; onDismiss: () => void; children: ReactNode }) {
  const { color } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Modal transparent visible onRequestClose={onDismiss}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={[styles.root, { backgroundColor: color.scrim, paddingTop: insets.top + layout.safeGap }]}>
        <Pressable accessible={false} onPress={onDismiss} style={StyleSheet.absoluteFill} />
        <View accessibilityViewIsModal onAccessibilityEscape={onDismiss} style={[styles.sheet, { backgroundColor: color.surface, paddingBottom: insets.bottom + space.md, paddingHorizontal: layout.gutter + Math.max(insets.left, insets.right) }]}>
          <View style={styles.header}>
            <T variant="heading" accessibilityRole="header" style={styles.title}>{title}</T>
            <IconButton icon="xmark" label="Close" onPress={onDismiss} />
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>{children}</ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: "flex-end", alignItems: "center" },
  sheet: { width: "100%", maxWidth: layout.modalWidth, maxHeight: "95%", borderTopLeftRadius: radius.sheet, borderTopRightRadius: radius.sheet, paddingTop: space.sm },
  header: { flexDirection: "row", alignItems: "center", gap: space.md },
  title: { flex: 1 },
  content: { gap: space.md, paddingTop: space.sm },
});
