import { router } from "expo-router";
import { StyleSheet, View } from "react-native";
import { Icon } from "@/components/icon";
import { IconButton } from "@/components/icon-button";
import { T } from "@/components/screen-text";
import { useTheme } from "@/theme/theme";
import { radius, size } from "@/theme/tokens";
import { useUnread } from "./unread";

/** The squad's chat, from the header of its page. How many messages are new rides on the bubble. */
export function ChatButton() {
  const { color } = useTheme();
  const unread = useUnread();
  return (
    <IconButton label={unread > 0 ? `Squad chat, ${unread} new ${unread === 1 ? "message" : "messages"}` : "Squad chat"} onPress={() => router.push("/chat")}>
      <Icon name={unread > 0 ? "bubble.left.and.bubble.right.fill" : "bubble.left.and.bubble.right"} size={size.icon.navigation} color={color.text} />
      {unread > 0 ? (
        <View style={[styles.count, { backgroundColor: color.accent }]}>
          <T variant="caption" tone="onAccent" numeric maxFontSizeMultiplier={1.1} style={styles.number}>
            {unread > 99 ? "99+" : String(unread)}
          </T>
        </View>
      ) : null}
    </IconButton>
  );
}

const styles = StyleSheet.create({
  count: { position: "absolute", top: 4, right: 0, minWidth: 18, height: 18, borderRadius: radius.pill, paddingHorizontal: 4, alignItems: "center", justifyContent: "center" },
  number: { fontSize: 12, lineHeight: 16 },
});
