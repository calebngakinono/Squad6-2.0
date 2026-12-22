import { NativeTabs } from "expo-router/native-tabs";
import { useUnread } from "@/features/chat/unread";
import { useTheme } from "@/theme/theme";

// The five places in the app: Home, Squad (activity, challenges, members), Standings, Nutrition, Social
// (your profile opens from the avatar on Home), on the native iOS tab bar (Liquid Glass on iOS 26): accent tint, Figtree
// labels, SF Symbols. Screens that cover the tab bar (live workout, join, settings…) live in the root
// Stack instead.
export default function TabsLayout() {
  const t = useTheme();
  // Unread squad-chat messages, as a badge on the Squad tab.
  const unread = useUnread();
  const label = t.text("caption");
  // Our Screen already pads for the safe area (which, inside a tab, includes the tab bar), so the
  // automatic scroll-view insets are turned off to avoid padding twice.
  const shared = { disableAutomaticContentInsets: true, contentStyle: { backgroundColor: t.color.background } } as const;

  return (
    <NativeTabs tintColor={t.color.accentText} labelStyle={{ fontFamily: label.fontFamily, fontWeight: label.fontWeight }}>
      <NativeTabs.Trigger name="index" {...shared}>
        <NativeTabs.Trigger.Label>Home</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: "house", selected: "house.fill" }} md="home" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="squad" {...shared}>
        <NativeTabs.Trigger.Label>Squad</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: "person.3", selected: "person.3.fill" }} md="group" />
        {unread > 0 ? <NativeTabs.Trigger.Badge>{unread > 99 ? "99+" : String(unread)}</NativeTabs.Trigger.Badge> : null}
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="standings" {...shared}>
        <NativeTabs.Trigger.Label>Standings</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="list.number" md="leaderboard" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="nutrition" {...shared}>
        <NativeTabs.Trigger.Label>Nutrition</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: "fork.knife.circle", selected: "fork.knife.circle.fill" }} md="restaurant" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="social" {...shared}>
        <NativeTabs.Trigger.Label>Social</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: "bubble.left.and.bubble.right", selected: "bubble.left.and.bubble.right.fill" }} md="forum" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
