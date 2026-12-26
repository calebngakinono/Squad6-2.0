import type { ReactNode } from "react";
import type { StyleProp, ViewStyle } from "react-native";
import { PressScale } from "@/components/press-scale";
import { chooseAction } from "@/lib/action-sheet";
import { haptic } from "@/lib/haptics";

export type PickProps<V> = {
  /** What is being chosen, for the sheet's title and screen readers ("Where", "Season"). */
  label: string;
  value: V;
  options: readonly { value: V; label: string }[];
  onChange: (value: V) => void;
};

type Props<V> = PickProps<V> & {
  /** What stands there, if it isn't the option's own name. Read out instead of it. */
  reads?: string;
  style: (state: { pressed: boolean }) => StyleProp<ViewStyle>;
  children: ReactNode;
};

/** Shows the current choice in its own look. Tapping it opens the system's sheet to pick another. */
export function Pick<V>({ label, value, options, onChange, reads, style, children }: Props<V>) {
  return (
    <PressScale
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${reads ?? options.find((o) => o.value === value)?.label ?? ""}`}
      accessibilityHint="Opens a list to choose another"
      onPress={async () => {
        haptic.select();
        const next = await chooseAction(label, options.map((o) => ({ label: o.label, value: o.value })));
        if (next !== null && next !== value) onChange(next);
      }}
      style={style}
    >
      {children}
    </PressScale>
  );
}
