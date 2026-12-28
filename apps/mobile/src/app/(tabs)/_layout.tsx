import { NativeTabs } from "expo-router/native-tabs";
import type { ReactNode } from "react";
import { AboveTabs, systemDraws } from "@/components/above-tabs";
import { useUnread } from "@/features/chat/unread";
import { WorkoutBar } from "@/features/workout/bar/workout-bar";
import { useWorkoutOpen } from "@/features/workout/use-workout";
import { tabImages } from "@/theme/tab-files";
import { primaryTabs, squadBadge } from "@/theme/tabs";
import { useTheme } from "@/theme/theme";

export default function TabsLayout() {
  const t = useTheme();
  const badge = squadBadge(useUnread());
  const bar = useWorkoutOpen() ? <WorkoutBar /> : null;
  const { fontFamily, fontWeight } = t.text("caption");
  const { accentText, accentSoft, surface, textSecondary, background } = t.color;

  return (
    <AboveTabs value={bar}>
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
        minimizeBehavior="never"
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
        {bar && systemDraws ? (
          <NativeTabs.BottomAccessory>
            <Once>{bar}</Once>
          </NativeTabs.BottomAccessory>
        ) : null}
      </NativeTabs>
    </AboveTabs>
  );
}

/** iOS keeps two copies of what stands above the tab bar: this one, and a small one for a tab bar that shrinks. Ours never does. */
function Once({ children }: { children: ReactNode }) {
  return NativeTabs.BottomAccessory.usePlacement() === "regular" ? children : null;
}
