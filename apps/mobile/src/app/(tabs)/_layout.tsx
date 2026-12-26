import { NativeTabs } from "expo-router/native-tabs";
import { useUnread } from "@/features/chat/unread";
import { tabImages } from "@/theme/tab-files";
import { primaryTabs, squadBadge } from "@/theme/tabs";
import { useTheme } from "@/theme/theme";

export default function TabsLayout() {
  const t = useTheme();
  const badge = squadBadge(useUnread());
  const { fontFamily, fontWeight } = t.text("caption");
  const { accentText, accentSoft, surface, textSecondary, background } = t.color;

  return (
    <NativeTabs
      tintColor={accentText}
      backgroundColor={surface}
      iconColor={{ default: textSecondary, selected: accentText }}
      labelStyle={{
        default: { fontFamily, fontWeight, color: textSecondary },
        selected: { fontFamily, fontWeight, color: accentText },
      }}
      labelVisibilityMode="labeled"
      indicatorColor={accentSoft}
      disableTransparentOnScrollEdge
    >
      {primaryTabs.map(({ name, label, sign }) => (
        <NativeTabs.Trigger
          key={name}
          name={name}
          testID={`tab-${name}`}
          accessibilityLabel={label}
          disableAutomaticContentInsets
          contentStyle={{ backgroundColor: background }}
        >
          <NativeTabs.Trigger.Label>{label}</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon src={tabImages[sign]} renderingMode="template" />
          {name === "squad" && badge ? <NativeTabs.Trigger.Badge>{badge}</NativeTabs.Trigger.Badge> : null}
        </NativeTabs.Trigger>
      ))}
    </NativeTabs>
  );
}
