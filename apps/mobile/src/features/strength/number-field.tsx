import { useState } from "react";
import { StyleSheet, TextInput } from "react-native";
import { useTheme } from "@/theme/theme";
import { borderWidth, space } from "@/theme/tokens";
import { parseNumber, trim } from "./units";

type Props = {
  value: number | null;
  /** Editing starts. */
  onStart?: () => void;
  /** Saves the typed number (null when cleared). */
  onCommit: (value: number | null) => void;
  /** Saves while typing, so a button tapped with the keypad still open uses the number on screen. */
  instant?: boolean;
  accessibilityLabel: string;
  placeholder?: string;
  decimal?: boolean;
  editable?: boolean;
  /** To read from a step away: the set someone is doing. */
  large?: boolean;
};

// A compact number for a set's weight, reps or seconds, set as a figure on a ruled line (no box): big
// enough to hit mid-workout, saved when you leave it (the return key, tapping elsewhere) or while you
// type (`instant`). The line shows where to type and turns to the focus colour while editing; a
// read-only figure has no line. Shows the saved value whenever it isn't being edited.
export function NumberField({ value, onStart, onCommit, instant = false, accessibilityLabel, placeholder, decimal = false, editable = true, large = false }: Props) {
  const t = useTheme();
  const [text, setText] = useState<string | null>(null); // null: not editing
  const shown = text ?? (value == null ? "" : trim(value));
  const save = (typed: string) => {
    const n = parseNumber(typed);
    if (Number.isNaN(n) || (n !== null && !decimal && !Number.isInteger(n))) return;
    if (n === value) return;
    onCommit(n);
  };
  const leave = () => {
    if (text === null) return;
    setText(null);
    // Saved already, and by now a button may have changed it.
    if (!instant) save(text);
  };
  return (
    <TextInput
      value={shown}
      onFocus={() => {
        onStart?.();
        setText(value == null ? "" : trim(value));
      }}
      onChangeText={(typed) => {
        setText(typed);
        if (instant) save(typed);
      }}
      onEndEditing={leave}
      onBlur={leave}
      editable={editable}
      keyboardType={decimal ? "decimal-pad" : "number-pad"}
      returnKeyType="done"
      selectTextOnFocus
      maxLength={decimal ? 6 : 4}
      placeholder={placeholder}
      placeholderTextColor={t.color.textMuted}
      selectionColor={t.color.accent}
      cursorColor={t.color.accent}
      maxFontSizeMultiplier={large ? 1.1 : 1.5}
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: !editable }}
      style={[
        t.text(large ? "timer" : "metric"),
        // No fixed line height: a text input clips tall digits otherwise.
        { lineHeight: undefined },
        styles.box,
        large && styles.large,
        {
          color: t.color.text,
          borderBottomColor: text !== null ? t.color.focus : editable ? t.color.borderStrong : "transparent",
        },
      ]}
    />
  );
}

const styles = StyleSheet.create({
  box: {
    minHeight: 48,
    borderBottomWidth: borderWidth.thick,
    paddingHorizontal: space.xs,
    textAlign: "center",
  },
  large: { fontSize: 72, minHeight: 82, paddingHorizontal: 0, paddingVertical: 0 },
});
