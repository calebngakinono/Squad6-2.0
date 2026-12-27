import { type ComponentRef, type ReactNode, type Ref, useRef, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View, type TextInputProps } from "react-native";
import { useKeepInView } from "@/components/in-sight";
import { useTheme } from "@/theme/theme";
import { borderWidth, minTouch, radius, size, space, state } from "@/theme/tokens";

/** What a ref on TextField points at: the underlying text input (focus, blur, clear). */
export type TextFieldHandle = ComponentRef<typeof TextInput>;

type Props = TextInputProps & {
  /** To move focus here from the previous field's return key. */
  ref?: Ref<TextFieldHandle>;
  label: string;
  /** Guidance shown under the field (format, limits). Replaced by `error` when there is one. */
  helper?: string;
  /** What is wrong and how to fix it. Turns the field red and is announced to screen readers. */
  error?: string | null;
  /** A link at the end of the label's line ("Forgot password?"). */
  action?: { label: string; onPress: () => void };
  /** A small control inside the field, at its end (show password). */
  trailing?: ReactNode;
  /** An icon inside the field, at its start. */
  leading?: ReactNode;
  /** Says the label without showing it: for a search field, whose icon and placeholder say what it is. */
  labelHidden?: boolean;
};

export function TextField({ label, helper, error, action, trailing, leading, labelHidden = false, onFocus, onBlur, editable = true, style, ...input }: Props) {
  const t = useTheme();
  const keepInView = useKeepInView();
  const whole = useRef<ComponentRef<typeof View>>(null);
  const [focused, setFocused] = useState(false);
  const message = error || helper;
  const outline = error ? t.color.danger : focused ? t.color.focus : t.color.borderStrong;
  // A thicker border while focused or in error; padding shrinks by the same amount so text never shifts.
  const thick = focused || !!error;
  return (
    <View ref={whole} style={styles.wrap} onLayout={focused ? () => keepInView(whole.current) : undefined}>
      {labelHidden ? null : (
        <View style={styles.heading}>
          <Text style={[t.text("label"), { color: t.color.text }]}>{label}</Text>
          {action ? (
            <Pressable accessibilityRole="button" onPress={action.onPress} hitSlop={(minTouch - 20) / 2} style={({ pressed }) => pressed && styles.pressed}>
              <Text style={[t.text("label"), { color: t.color.accentText }]}>{action.label}</Text>
            </Pressable>
          ) : null}
        </View>
      )}
      <View>
        <TextInput
          {...(input.inputMode === "search" ? { returnKeyType: "search", autoCorrect: false, clearButtonMode: "while-editing" } as const : {})}
          accessibilityLabel={label}
          accessibilityHint={message || undefined}
          accessibilityState={{ disabled: !editable }}
          editable={editable}
          placeholderTextColor={t.color.textMuted}
          selectionColor={t.color.accent}
          cursorColor={t.color.accent}
          // On the navy field the keyboard is dark too, whatever the phone's appearance.
          keyboardAppearance={t.mode === "light" ? "light" : "dark"}
          onFocus={(e) => {
            setFocused(true);
            keepInView(whole.current);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          style={[
            // iOS draws single-line input text off-center when a lineHeight is set.
            input.multiline ? t.text("body") : { ...t.text("body"), lineHeight: undefined },
            styles.input,
            {
              color: t.color.text,
              backgroundColor: editable ? t.color.surface : t.color.surfaceSunken,
              borderColor: outline,
              borderWidth: thick ? borderWidth.thick : borderWidth.thin,
              paddingHorizontal: space.md - (thick ? borderWidth.thick - borderWidth.thin : 0),
            },
            trailing ? styles.beside : null,
            leading ? styles.after : null,
            style,
          ]}
          {...input}
        />
        {leading ? (
          <View pointerEvents="none" style={styles.leading}>
            {leading}
          </View>
        ) : null}
        {trailing ? <View style={styles.trailing}>{trailing}</View> : null}
      </View>
      {message ? (
        <Text
          style={[t.text("small"), { color: error ? t.color.danger : t.color.textMuted }]}
          accessibilityLiveRegion={error ? "polite" : "none"}
        >
          {message}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.sm },
  heading: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", columnGap: space.md },
  pressed: { opacity: state.pressedOpacity },
  trailing: { position: "absolute", right: space.xs, top: 0, bottom: 0, justifyContent: "center" },
  beside: { paddingRight: minTouch + space.sm },
  leading: { position: "absolute", left: space.md, top: 0, bottom: 0, justifyContent: "center" },
  after: { paddingLeft: space.md + size.icon.action + space.inset },
  input: {
    minHeight: size.control,
    borderRadius: radius.field,
    borderCurve: "continuous",
    paddingVertical: space.sm + space.xs,
  },
});
