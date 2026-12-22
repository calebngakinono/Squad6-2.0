import type { ReactNode } from "react";
import { PressScale } from "@/components/press-scale";
import { Icon, type SFSymbol } from "@/components/icon";
import { useTheme } from "@/theme/theme";
import { minTouch, radius, size } from "@/theme/tokens";

type Props = { label: string; onPress: () => void; disabled?: boolean } &
  ({ icon: SFSymbol; children?: never } | { children: ReactNode; icon?: never });

export function IconButton({ label, icon, onPress, disabled, children }: Props) {
  const { color } = useTheme();
  return (
    <PressScale
      accessibilityLabel={label}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: minTouch, minWidth: minTouch, alignItems: "center", justifyContent: "center",
        borderRadius: radius.pill, backgroundColor: pressed ? color.surfacePressed : "transparent",
      })}
    >
      {icon ? <Icon name={icon} color={disabled ? color.disabled : color.text} size={size.icon.action} /> : children}
    </PressScale>
  );
}
