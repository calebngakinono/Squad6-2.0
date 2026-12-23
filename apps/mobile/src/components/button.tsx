import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { Icon, type SFSymbol } from "@/components/icon";
import { PressScale } from "@/components/press-scale";
import { haptic } from "@/lib/haptics";
import { elevationStyle, useTheme } from "@/theme/theme";
import { radius, size, space, state, type ColorRole } from "@/theme/tokens";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "destructive" | "destructiveGhost";

type Props = {
  label: string;
  icon?: SFSymbol;
  detail?: { icon: SFSymbol; text: string };
  onPress: () => void;
  /**
   * primary: the one main action on a screen. secondary: other actions. ghost: low-emphasis actions
   * (inline "Change", "Skip"). destructive: the confirmed, final step of removing something (delete
   * account). destructiveGhost: a quiet way into a destructive flow that a confirmation then guards
   * (discard workout, leave squad, remove a set), so it never competes with the primary action.
   */
  variant?: ButtonVariant;
  /** Shows a spinner and blocks taps while an action runs. */
  busy?: boolean;
  disabled?: boolean;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  testID?: string;
};

type Look = { bg: ColorRole | null; pressedBg: ColorRole | null; fg: ColorRole; glow?: boolean; line?: ColorRole };

const looks: Record<ButtonVariant, Look> = {
  // The action bar: brand teal with ink lettering, in every appearance. The one thing to press.
  primary: { bg: "accent", pressedBg: "accentPressed", fg: "onAccent", glow: true },
  // A mint-filled bar in plain sentence case (2026-12-10, was outlined caps): clearly something to tap,
  // in the action colour family, yet quieter than the teal primary beside it.
  secondary: { bg: "accentSoft", pressedBg: "accentSoftPressed", fg: "accentText" },
  ghost: { bg: null, pressedBg: "surfacePressed", fg: "text" },
  destructive: { bg: "danger", pressedBg: "dangerPressed", fg: "onDanger" },
  destructiveGhost: { bg: null, pressedBg: "dangerSoft", fg: "danger" },
};

export function Button({
  label,
  icon,
  detail,
  onPress,
  variant = "primary",
  busy = false,
  disabled = false,
  accessibilityLabel,
  accessibilityHint,
  testID,
}: Props) {
  const t = useTheme();
  const look = looks[variant];
  const inactive = disabled || busy;
  const fg = t.color[look.fg];
  // Keep the label and optional time estimate together as one accessible action.
  const bar = variant !== "ghost" && variant !== "destructiveGhost";
  const prominent = variant === "primary" || variant === "destructive";
  return (
    <PressScale
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? (detail ? `${label}, ${detail.text}` : label)}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: inactive, busy }}
      disabled={inactive}
      onPress={() => {
        if (variant === "primary" || variant === "destructive") haptic.tap();
        onPress();
      }}
      testID={testID}
      style={({ pressed }) => [
        styles.base,
        {
          backgroundColor: pressed && look.pressedBg ? t.color[look.pressedBg] : look.bg ? t.color[look.bg] : "transparent",
          opacity: disabled && !busy ? state.disabledOpacity : 1,
        },
        look.line && { borderWidth: 2, borderColor: t.color[look.line] },
        !bar && styles.link,
        look.glow && !inactive && elevationStyle(t.elevation.glow, t.color),
      ]}
    >
      {/* The label stays in the layout while busy so the button does not change size. */}
      <View style={[styles.content, detail && styles.split, busy && styles.hidden]}>
        <View style={styles.group}>
          {icon ? <Icon name={icon} size={size.icon.action} color={fg} /> : null}
          <Text maxFontSizeMultiplier={bar ? 1.6 : undefined} style={[t.text(prominent ? "action" : "button"), styles.label, { color: fg }, variant === "ghost" && { textDecorationLine: "underline", textDecorationColor: t.color.textMuted }]}>{label}</Text>
        </View>
        {detail ? (
          <View style={styles.group}>
            <Icon name={detail.icon} size={size.icon.detail} color={fg} />
            <Text maxFontSizeMultiplier={1.6} style={[t.text("label"), styles.label, { color: fg }]}>{detail.text}</Text>
          </View>
        ) : null}
      </View>
      {busy && (
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          <View style={styles.spinner}>
            <ActivityIndicator color={fg} />
          </View>
        </View>
      )}
    </PressScale>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: size.control,
    borderRadius: radius.bar,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    borderCurve: "continuous",
  },
  content: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: space.sm, flexWrap: "wrap", alignSelf: "stretch" },
  split: { justifyContent: "space-between" },
  group: { flexDirection: "row", alignItems: "center", gap: space.sm, maxWidth: "100%" },
  label: { textAlign: "center", flexShrink: 1 },
  // A text action: a pill-shaped pressed area that hugs the words.
  link: { borderRadius: radius.pill },
  hidden: { opacity: 0 },
  spinner: { flex: 1, alignItems: "center", justifyContent: "center" },
});
