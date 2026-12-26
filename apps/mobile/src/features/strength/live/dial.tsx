import { useEffect, useEffectEvent, useState } from "react";
import { Keyboard, StyleSheet, View } from "react-native";
import { Icon } from "@/components/icon";
import { PressScale } from "@/components/press-scale";
import { T } from "@/components/screen-text";
import { haptic } from "@/lib/haptics";
import { useTheme } from "@/theme/theme";
import { radius, size, space } from "@/theme/tokens";
import { NumberField } from "../number-field";

type Props = {
  value: number | null;
  /** Below the figure: "lb", "reps". */
  unit: string;
  /** Read aloud: "Weight in pounds". */
  label: string;
  step: number;
  min?: number;
  max: number;
  decimal?: boolean;
  /** Where to begin when there is no number yet: the first tap on more or less gives this one. */
  start?: number;
  /** The new number, or null when it was cleared. */
  onChange: (value: number | null) => void;
};

/** Held down, a button goes on by itself this often. */
const REPEAT = 90;
const HOLD = 350;

// One number of a set, to read from the floor and change with a thumb: the figure (tap it to type), and under it less and
// more, as large as a button. Holding one down goes on until it is let go.
export function Dial({ value, unit, label, step, min = 0, max, decimal, start, onChange }: Props) {
  const t = useTheme();
  const [held, setHeld] = useState<1 | -1 | null>(null);
  const turn = (by: 1 | -1) => {
    const next = value === null && start !== undefined ? start : Math.min(max, Math.max(min, Math.round(((value ?? 0) + by * step) * 10) / 10));
    if (next === value) return;
    // It shows what is being typed for as long as the keypad is open.
    Keyboard.dismiss();
    haptic.select();
    onChange(next);
  };
  const again = useEffectEvent(turn);
  useEffect(() => {
    if (!held) return;
    const timer = setInterval(() => again(held), REPEAT);
    return () => clearInterval(timer);
  }, [held]);

  const button = (by: 1 | -1) => (
    <PressScale
      accessibilityRole="button"
      accessibilityLabel={`${label}, ${by > 0 ? "more" : "less"}`}
      onPress={() => turn(by)}
      onLongPress={() => setHeld(by)}
      delayLongPress={HOLD}
      onPressOut={() => setHeld(null)}
      style={({ pressed }) => [styles.button, { backgroundColor: pressed ? t.color.surfacePressed : t.color.surface }]}
    >
      <Icon name={by > 0 ? "plus" : "minus"} size={size.icon.navigation} color={t.color.text} />
    </PressScale>
  );
  return (
    <View style={styles.dial}>
      <NumberField large value={value} decimal={decimal} instant placeholder={start === undefined ? "–" : String(start)} accessibilityLabel={label} onCommit={onChange} />
      <T variant="label" tone="textMuted" align="center">
        {unit}
      </T>
      <View style={styles.buttons}>
        {button(-1)}
        {button(1)}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  dial: { flex: 1 },
  buttons: { flexDirection: "row", gap: space.xs, marginTop: space.sm },
  button: { flex: 1, minHeight: size.control, alignItems: "center", justifyContent: "center", borderRadius: radius.bar, borderCurve: "continuous" },
});
