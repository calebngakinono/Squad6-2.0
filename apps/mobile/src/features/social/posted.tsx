import type { ReactNode } from "react";
import { Pressable, type StyleProp, type ViewStyle } from "react-native";

type Props = {
  /** All that is on it, for a screen reader. */
  label: string;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
};

// A picture the app drew for a post. In the feed a tap opens the post; on the post's own page it is just there.
export function Posted({ label, onPress, style, children }: Props) {
  return (
    <Pressable
      accessible
      accessibilityRole={onPress ? "button" : "image"}
      accessibilityLabel={label}
      accessibilityHint={onPress && "Opens this post"}
      disabled={!onPress}
      onPress={onPress}
      style={style}
    >
      {children}
    </Pressable>
  );
}
