import { router } from "expo-router";
import { Icon } from "@/components/icon";
import { IconButton } from "@/components/icon-button";
import { useTheme } from "@/theme/theme";
import { size } from "@/theme/tokens";
import { useUnread } from "./unread";

/** The squad's chat, from the header of its page. How many messages are new rides on the bubble. */
export function ChatButton() {
  const { color } = useTheme();
  const unread = useUnread();
  return (
    <IconButton label={unread > 0 ? `Squad chat, ${unread} new ${unread === 1 ? "message" : "messages"}` : "Squad chat"} unread={unread} onPress={() => router.push("/chat")}>
      <Icon name={unread > 0 ? "bubble.left.and.bubble.right.fill" : "bubble.left.and.bubble.right"} size={size.icon.navigation} color={color.text} />
    </IconButton>
  );
}
