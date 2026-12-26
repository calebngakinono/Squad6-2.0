import { joinParts, spoken } from "@squad-six/shared";
import { router } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { Icon } from "@/components/icon";
import { ListRow } from "@/components/list-row";
import { SectionHeader } from "@/components/section-header";
import { minutesText } from "@/features/history/log";
import { dayLabel } from "@/features/history/view";
import { deviceToday } from "@/lib/today";
import { useTheme } from "@/theme/theme";
import { size } from "@/theme/tokens";
import { ACTIVITY_SYMBOL } from "../activity-symbol";
import type { Candidate } from "./candidates";

const SHOWN = 3;

/** "Today, 7:02 AM". The time says which one of a day's workouts it is. */
const when = (at: Date) => `${dayLabel(deviceToday(at), new Date())}, ${at.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}`;

// On Home: workouts that other apps saved to Apple Health and that wait to be added (the in-app side of the notification).
export function FoundWorkouts({ list }: { list: readonly Candidate[] }) {
  const { color } = useTheme();
  const [all, setAll] = useState(false);
  if (list.length === 0) return null;
  const shown = all ? list : list.slice(0, SHOWN);
  return (
    <View>
      <SectionHeader
        title={list.length === 1 ? "A workout to add" : `${list.length} workouts to add`}
        subtitle="Found in Apple Health"
        action={list.length > SHOWN ? { label: all ? "Show fewer" : "Show all", onPress: () => setAll(!all) } : undefined}
      />
      {shown.map((c, i) => {
        const detail = joinParts(when(new Date(c.start)), minutesText(Math.round((c.end - c.start) / 60_000)));
        return (
          <ListRow
            key={c.id}
            leading={<Icon name={ACTIVITY_SYMBOL[c.squadActivity]} size={size.icon.navigation} color={color.accentText} />}
            title={c.title}
            subtitle={detail}
            divider={i < shown.length - 1}
            accessibilityLabel={`${c.title}. ${spoken(detail)}`}
            accessibilityHint="Shows the workout so you can add it or dismiss it"
            onPress={() => router.push({ pathname: "/import-workout", params: { id: c.id } })}
          />
        );
      })}
    </View>
  );
}
