import { useState, type ComponentProps } from "react";
import { Icon } from "@/components/icon";
import { IconButton } from "@/components/icon-button";
import { TextField } from "@/components/text-field";
import { useTheme } from "@/theme/theme";
import { size } from "@/theme/tokens";

type Props = Omit<ComponentProps<typeof TextField>, "secureTextEntry" | "trailing">;

// A password, hidden until the eye is tapped: typing one blind on a phone is where most mistakes happen.
export function PasswordField(props: Props) {
  const { color } = useTheme();
  const [shown, setShown] = useState(false);
  return (
    <TextField
      autoCapitalize="none"
      autoCorrect={false}
      spellCheck={false}
      {...props}
      secureTextEntry={!shown}
      trailing={
        <IconButton label={shown ? "Hide password" : "Show password"} onPress={() => setShown(!shown)}>
          <Icon name={shown ? "eye.slash" : "eye"} size={size.icon.action} color={color.textMuted} flat />
        </IconButton>
      }
    />
  );
}
