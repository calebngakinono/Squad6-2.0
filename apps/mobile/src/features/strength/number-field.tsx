import { useState } from "react";
import { StyleSheet, TextInput } from "react-native";
import { useTheme } from "@/theme/theme";
import { borderWidth, radius, space } from "@/theme/tokens";
import { parseNumber, trim } from "./units";

type Props = {
  value: number | null;
  /** Saves the typed number (null when cleared). Return false to put the old value back (invalid). */
  onCommit: (value: number | null) => boolean;
  accessibilityLabel: string;
  placeholder?: string;
  decimal?: boolean;
  editable?: boolean;
};

// A compact number box for a set's weight, reps or seconds: big enough to hit mid-workout, saved when
// you leave it (the return key, tapping elsewhere). Shows the saved value whenever it isn't being edited.
export function NumberField({ value, onCommit, accessibilityLabel, placeholder, decimal = false, editable = true }: Props) {
  const t = useTheme();
  const [text, setText] = useState<string | null>(null); // null: not editing
  const shown = text ?? (value == null ? "" : trim(value));
  const commit = () => {
    if (text === null) return;
    const n = parseNumber(text);
    setText(null);
    if (Number.isNaN(n) || (n !== null && !decimal && !Number.isInteger(n))) return;
    if (n === value) return;
    onCommit(n);
  };
  return (
    <TextInput
      value={shown}
      onFocus={() => setText(value == null ? "" : trim(value))}
      onChangeText={setText}
      onEndEditing={commit}
      onBlur={commit}
      editable={editable}
      keyboardType={decimal ? "decimal-pad" : "number-pad"}
      returnKeyType="done"
      selectTextOnFocus
      maxLength={decimal ? 6 : 4}
      placeholder={placeholder}
      placeholderTextColor={t.color.textMuted}
      selectionColor={t.color.accent}
      cursorColor={t.color.accent}
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: !editable }}
      style={[
        t.text("label"),
        { lineHeight: undefined, fontVariant: ["tabular-nums"] },
        styles.box,
        {
          color: t.color.text,
          backgroundColor: editable ? t.color.surfaceSunken : "transparent",
          borderColor: text !== null ? t.color.focus : "transparent",
        },
      ]}
    />
  );
}

const styles = StyleSheet.create({
  box: {
    minHeight: 44,
    borderRadius: radius.field - 4,
    borderCurve: "continuous",
    borderWidth: borderWidth.thick,
    paddingHorizontal: space.sm,
    textAlign: "center",
  },
});
