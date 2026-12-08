import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { PressScale } from "@/components/press-scale";
import { haptic } from "@/lib/haptics";
import { elevationStyle, useTheme } from "@/theme/theme";
import { radius, size, space, state, type ColorRole } from "@/theme/tokens";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "destructive" | "destructiveGhost";

type Props = {
  label: string;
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

type Look = { bg: ColorRole | null; pressedBg: ColorRole | null; fg: ColorRole; glow?: boolean };

const looks: Record<ButtonVariant, Look> = {
  // Electric accent with a soft accent light under it: the one thing on the screen to press.
  primary: { bg: "accent", pressedBg: "accentPressed", fg: "onAccent", glow: true },
  // A filled graphite (or white-on-grey) pill: the quiet alternative beside a primary.
  secondary: { bg: "surfaceRaised", pressedBg: "surfacePressed", fg: "text" },
  ghost: { bg: null, pressedBg: "surfacePressed", fg: "accentText" },
  destructive: { bg: "danger", pressedBg: "dangerPressed", fg: "onDanger" },
  destructiveGhost: { bg: null, pressedBg: "dangerSoft", fg: "danger" },
};

export function Button({
  label,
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
  // Secondary sits on the ground in dark mode, where graphite needs a hairline to read as a button.
  const outlined = variant === "secondary";
  return (
    <PressScale
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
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
        outlined && { borderWidth: StyleSheet.hairlineWidth, borderColor: t.color.border },
        outlined && elevationStyle(t.elevation.raised, t.color),
        look.glow && !inactive && elevationStyle(t.elevation.glow, t.color),
      ]}
    >
      {/* The label stays in the layout while busy so the button does not change size. */}
      <Text style={[t.text("button"), styles.label, { color: fg }, busy && styles.hidden]}>{label}</Text>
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
    borderRadius: radius.pill,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
    borderCurve: "continuous",
  },
  label: { textAlign: "center" },
  hidden: { opacity: 0 },
  spinner: { flex: 1, alignItems: "center", justifyContent: "center" },
});
