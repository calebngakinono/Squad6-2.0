import type { ReactNode } from "react";
import { ActivityIndicator, Pressable, StyleSheet, TextInput, View } from "react-native";
import { Icon } from "@/components/icon";
import { useTheme } from "@/theme/theme";
import { borderWidth, minTouch, radius, size, space, state } from "@/theme/tokens";

type Props = {
  /** What is written here, for a screen reader ("Comment"), and what sending does ("Send comment"). */
  label: string;
  sendLabel: string;
  placeholder: string;
  value: string;
  onChangeText: (value: string) => void;
  maxLength: number;
  onSend: () => void;
  sending: boolean;
  /** In front of the field: a way to add a photo. */
  leading?: ReactNode;
  /** Opens the keyboard at once. */
  autoFocus?: boolean;
};

/** One line of it, with the button inside. */
const HIGH = minTouch + space.xs;
const SEND = 40;

// Where people write to each other: comments, and later the squad's chat and private messages. It grows with what is written, for
// a few lines, and the button in it sends. It belongs into a screen's footer, so it stays on top of the keyboard.
export function MessageField({ label, sendLabel, placeholder, value, onChangeText, maxLength, onSend, sending, leading, autoFocus }: Props) {
  const t = useTheme();
  const ready = value.trim().length > 0 && !sending;
  return (
    <View style={styles.row}>
      {leading ? <View style={styles.leading}>{leading}</View> : null}
      <View style={[styles.field, { backgroundColor: t.color.surface, borderColor: t.color.borderStrong }]}>
        <TextInput
          accessibilityLabel={label}
          placeholder={placeholder}
          placeholderTextColor={t.color.textMuted}
          selectionColor={t.color.accent}
          cursorColor={t.color.accent}
          keyboardAppearance={t.mode === "light" ? "light" : "dark"}
          multiline
          autoFocus={autoFocus}
          maxLength={maxLength}
          value={value}
          onChangeText={onChangeText}
          style={[t.text("body"), styles.input, { color: t.color.text }]}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={sendLabel}
          accessibilityState={{ disabled: !ready, busy: sending }}
          disabled={!ready}
          onPress={onSend}
          hitSlop={(minTouch - SEND) / 2}
          style={({ pressed }) => [styles.send, { backgroundColor: ready || sending ? t.color.accent : t.color.surfaceRaised }, pressed && styles.pressed]}
        >
          {sending ? <ActivityIndicator color={t.color.onAccent} /> : <Icon name="arrow.up" size={size.icon.action} color={ready ? t.color.onAccent : t.color.textMuted} />}
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "flex-end", gap: space.inset },
  leading: { minHeight: HIGH, justifyContent: "center" },
  field: { flex: 1, flexDirection: "row", alignItems: "flex-end", minHeight: HIGH, borderRadius: radius.sheet, borderCurve: "continuous", borderWidth: borderWidth.thin },
  // The words sit in the middle of one line, whatever the text size.
  input: { flex: 1, maxHeight: 148, paddingLeft: space.md, paddingRight: space.sm, paddingTop: 13, paddingBottom: 13 },
  send: { width: SEND, height: SEND, margin: (HIGH - SEND) / 2 - borderWidth.thin, borderRadius: radius.pill, alignItems: "center", justifyContent: "center" },
  pressed: { opacity: state.pressedOpacity },
});
