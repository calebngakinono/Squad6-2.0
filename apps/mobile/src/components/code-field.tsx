import { useRef, useState, type ComponentRef, type Ref } from "react";
import { StyleSheet, TextInput, View, type TextInputProps } from "react-native";
import { useKeepInView } from "@/components/in-sight";
import { T } from "@/components/screen-text";
import type { TextFieldHandle } from "@/components/text-field";
import { useTheme } from "@/theme/theme";
import { borderWidth, radius, size, space } from "@/theme/tokens";

/** What a code is made of, what of the typed or pasted text belongs to it, and the keyboard it needs. */
export type CodeKind = { length: number; read: (typed: string) => string; input: TextInputProps };

type Props = {
  ref?: Ref<TextFieldHandle>;
  label: string;
  /** Default: the six digits from an email. */
  kind?: CodeKind;
  value: string;
  onChange: (code: string) => void;
  /** Called when the last character is in. */
  onFilled?: () => void;
  helper?: string;
  error?: string | null;
  autoFocus?: boolean;
  testID?: string;
};

export const CODE_LENGTH = 6;
const EMAILED: CodeKind = { length: CODE_LENGTH, read: (typed) => typed.replace(/\D/g, ""), input: { keyboardType: "number-pad", autoComplete: "one-time-code" } };

// A code, one box for each character. It is a single text input drawn as boxes, so pasting, the keyboard's
// suggested code and screen readers work as in any other field.
export function CodeField({ ref, label, kind = EMAILED, value, onChange, onFilled, helper, error, autoFocus, testID }: Props) {
  const { length, read, input } = kind;
  const t = useTheme();
  const keepInView = useKeepInView();
  const whole = useRef<ComponentRef<typeof View>>(null);
  const [focused, setFocused] = useState(false);
  return (
    <View ref={whole} style={styles.wrap} onLayout={focused ? () => keepInView(whole.current) : undefined}>
      <T variant="label">{label}</T>
      <View>
        <View style={styles.boxes} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {Array.from({ length }, (_, i) => {
            const next = focused && i === Math.min(value.length, length - 1);
            return (
              <View
                key={i}
                style={[
                  styles.box,
                  i === length / 2 && styles.half,
                  {
                    backgroundColor: t.color.surface,
                    borderColor: error ? t.color.danger : next ? t.color.focus : t.color.borderStrong,
                    borderWidth: next || error ? borderWidth.thick : borderWidth.thin,
                  },
                ]}
              >
                {value[i] ? <T variant="metric">{value[i]}</T> : next ? <View style={[styles.caret, { backgroundColor: t.color.accentText }]} /> : null}
              </View>
            );
          })}
        </View>
        <TextInput
          ref={ref}
          testID={testID}
          value={value}
          onChangeText={(typed) => {
            const code = read(typed).slice(0, length);
            onChange(code);
            if (code.length === length && value.length < length) onFilled?.();
          }}
          autoFocus={autoFocus}
          {...input}
          keyboardAppearance={t.mode === "light" ? "light" : "dark"}
          accessibilityLabel={label}
          accessibilityHint={error ?? helper}
          caretHidden
          selectionColor="transparent"
          onFocus={() => {
            setFocused(true);
            keepInView(whole.current);
          }}
          onBlur={() => setFocused(false)}
          style={styles.input}
        />
      </View>
      {error ? (
        <T variant="small" tone="danger" accessibilityLiveRegion="polite">
          {error}
        </T>
      ) : helper ? (
        <T variant="small" tone="textMuted">
          {helper}
        </T>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.sm },
  boxes: { flexDirection: "row", gap: space.sm },
  box: { flex: 1, height: size.control, borderRadius: radius.field, borderCurve: "continuous", alignItems: "center", justifyContent: "center" },
  // Read, and usually written, in two halves.
  half: { marginLeft: space.sm },
  caret: { width: 2, height: size.icon.navigation, borderRadius: radius.pill },
  // Over the boxes, with its own text unseen.
  input: { ...StyleSheet.absoluteFill, color: "transparent", backgroundColor: "transparent" },
});
