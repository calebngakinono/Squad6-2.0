import { useRef, useState, type ComponentRef, type Ref } from "react";
import { StyleSheet, TextInput, View } from "react-native";
import { useKeepInView } from "@/components/screen";
import { T } from "@/components/screen-text";
import type { TextFieldHandle } from "@/components/text-field";
import { useTheme } from "@/theme/theme";
import { borderWidth, radius, size, space } from "@/theme/tokens";

type Props = {
  ref?: Ref<TextFieldHandle>;
  label: string;
  value: string;
  onChange: (digits: string) => void;
  /** Called when the last digit is in. */
  onFilled?: () => void;
  error?: string | null;
  autoFocus?: boolean;
  testID?: string;
};

export const CODE_LENGTH = 6;
const HALF = CODE_LENGTH / 2;

// The six digits from an email, one box each. It is a single text input drawn as boxes, so pasting, the keyboard's
// suggested code and screen readers work as in any other field.
export function CodeField({ ref, label, value, onChange, onFilled, error, autoFocus, testID }: Props) {
  const t = useTheme();
  const keepInView = useKeepInView();
  const whole = useRef<ComponentRef<typeof View>>(null);
  const [focused, setFocused] = useState(false);
  return (
    <View ref={whole} style={styles.wrap} onLayout={focused ? () => keepInView(whole.current) : undefined}>
      <T variant="label">{label}</T>
      <View>
        <View style={styles.boxes} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {Array.from({ length: CODE_LENGTH }, (_, i) => {
            const next = focused && i === Math.min(value.length, CODE_LENGTH - 1);
            return (
              <View
                key={i}
                style={[
                  styles.box,
                  i === HALF && styles.half,
                  {
                    backgroundColor: t.color.surface,
                    borderColor: error ? t.color.danger : next ? t.color.focus : t.color.borderStrong,
                    borderWidth: next || error ? borderWidth.thick : borderWidth.thin,
                  },
                ]}
              >
                {value[i] ? <T variant="metric">{value[i]}</T> : next ? <View style={[styles.caret, { backgroundColor: t.color.accent }]} /> : null}
              </View>
            );
          })}
        </View>
        <TextInput
          ref={ref}
          testID={testID}
          value={value}
          onChangeText={(typed) => {
            const digits = typed.replace(/\D/g, "").slice(0, CODE_LENGTH);
            onChange(digits);
            if (digits.length === CODE_LENGTH && value.length < CODE_LENGTH) onFilled?.();
          }}
          autoFocus={autoFocus}
          keyboardType="number-pad"
          keyboardAppearance={t.mode === "light" ? "light" : "dark"}
          autoComplete="one-time-code"
          accessibilityLabel={label}
          accessibilityHint={error ?? undefined}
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
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.sm },
  boxes: { flexDirection: "row", gap: space.sm },
  box: { flex: 1, height: size.control, borderRadius: radius.field, borderCurve: "continuous", alignItems: "center", justifyContent: "center" },
  // Read, and usually written, as two groups of three.
  half: { marginLeft: space.sm },
  caret: { width: 2, height: size.icon.navigation, borderRadius: radius.pill },
  // Over the boxes, with its own text unseen.
  input: { ...StyleSheet.absoluteFill, color: "transparent", backgroundColor: "transparent" },
});
