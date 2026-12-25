import { useState } from "react";
import { StyleSheet, TextInput } from "react-native";
import { useTheme } from "@/theme/theme";
import { borderWidth, space } from "@/theme/tokens";
import { parseNumber, trim } from "./units";

type Props = {
  value: number | null;
  /** Editing starts. */
  onStart?: () => void;
  /** The typed number, null when it was cleared. While typing, so a button tapped with the keypad still open uses the number on screen. */
  onChange: (value: number | null) => void;
  accessibilityLabel: string;
  placeholder?: string;
  decimal?: boolean;
  /** To read from a step away: the set someone is doing. */
  large?: boolean;
};

// A compact number for a set's weight, reps or seconds, set as a figure on a ruled line (no box), which turns to the focus
// colour while editing. Shows the saved value whenever it isn't being edited.
export function NumberField({ value, onStart, onChange, accessibilityLabel, placeholder, decimal = false, large = false }: Props) {
  const t = useTheme();
  const [text, setText] = useState<string | null>(null); // null: not editing
  const saved = value == null ? "" : trim(value);
  const type = (typed: string) => {
    setText(typed);
    const n = parseNumber(typed);
    if (Number.isNaN(n) || (n !== null && !decimal && !Number.isInteger(n)) || n === value) return;
    onChange(n);
  };
  return (
    <TextInput
      value={text ?? saved}
      onFocus={() => {
        onStart?.();
        setText(saved);
      }}
      onChangeText={type}
      onEndEditing={() => setText(null)}
      onBlur={() => setText(null)}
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
      style={[
        t.text(large ? "timer" : "metric"),
        // No fixed line height: a text input clips tall digits otherwise.
        { lineHeight: undefined },
        styles.box,
        large && styles.large,
        { color: t.color.text, borderBottomColor: text !== null ? t.color.focus : t.color.borderStrong },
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
