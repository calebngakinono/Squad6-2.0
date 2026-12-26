import { StyleSheet } from "react-native";
import { PressScale } from "@/components/press-scale";
import { T } from "@/components/screen-text";
import { minTouch, state } from "@/theme/tokens";

type Props = {
  /** The question in front of it: "Didn't get it?" */
  lead?: string;
  label: string;
  onPress: () => void;
  disabled?: boolean;
  align?: "left" | "center";
};

// A quiet way out next to a screen's main action: "New to Squad Six? Get started".
export function TextLink({ lead, label, onPress, disabled = false, align = "left" }: Props) {
  return (
    <PressScale
      accessibilityRole="button"
      accessibilityLabel={lead ? `${lead} ${label}` : label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.link, { alignSelf: align === "center" ? "center" : "flex-start", opacity: disabled ? state.disabledOpacity : pressed ? state.pressedOpacity : 1 }]}
    >
      <T variant="small" tone="textMuted" align={align}>
        {lead ? `${lead} ` : ""}
        <T variant="label" tone="accent">
          {label}
        </T>
      </T>
    </PressScale>
  );
}

const styles = StyleSheet.create({
  link: { minHeight: minTouch, justifyContent: "center" },
});
