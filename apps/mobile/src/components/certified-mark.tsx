import { View } from "react-native";
import { Icon } from "@/components/icon";
import { useTheme } from "@/theme/theme";

/**
 * The certified check after an athlete's name in Social. Only Squad Six grants it (an operator, in the
 * database); it means the account is who it says it is, nothing more: no extra reach or points.
 * Screen readers hear "certified" with the name.
 */
export function CertifiedMark({ size = 15 }: { size?: number }) {
  const t = useTheme();
  return (
    <View accessible accessibilityLabel="Certified" accessibilityRole="image">
      <Icon name="checkmark.seal.fill" size={size} color={t.color.accentText} />
    </View>
  );
}
