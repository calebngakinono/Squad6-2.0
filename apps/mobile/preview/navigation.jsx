import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Screen } from "@/components/screen";
import { SectionHeader } from "@/components/section-header";
import { Button } from "@/components/button";
import { ListRow } from "@/components/list-row";
import { T } from "@/components/screen-text";
import { space } from "@/theme/tokens";
import { useGymToday } from "@/features/strength/today";

const destinations = {
  squad: ["Squad", "Your teammates, challenges and squad chat"],
  standings: ["Standings", "Athletes and squads by city, country and season"],
  nutrition: ["Nutrition", "Meal diary and nutrition goals"],
  social: ["Social", "Community feed and messages"],
  strength: ["Workout", "Personalized training program"],
  workout: ["Active workout", "Set tracking and rest timer"],
  profile: ["Profile", "Training history and achievements"],
  settings: ["Settings", "Account, devices and privacy"],
};

// Only the transitions are under review. No real workouts, accounts or subscriptions.
export function Destination({ name, isTab, workoutTab }) {
  const [title, subtitle] = destinations[name];
  const gym = useGymToday("0");
  return (
    <Screen aboveTabBar={isTab} contentStyle={{ gap: space.inset }}>
      <StatusBar style="light" />
      <SectionHeader level="screen" title={title} subtitle={subtitle}
        action={!isTab ? { label: "Back", onPress: () => router.canGoBack() ? router.back() : router.replace("/") } : undefined} />
      {name === "strength" && gym ? (
        <>
          <SectionHeader title={gym.plan.title} />
          {gym.plan.items.map(item => <ListRow key={item.id} title={item.name} value={`${item.sets.length} sets`} />)}
          <Button label="Return to Home" variant="secondary" onPress={() => router.navigate("/")} />
        </>
      ) : null}
      {name === "profile" ? (
        <>
          <ListRow title="Settings" onPress={() => router.push("/settings")} />
          {workoutTab ? <ListRow title="Nutrition" onPress={() => router.push("/nutrition")} /> : null}
        </>
      ) : null}
      <T variant="small" tone="textMuted">Navigation sample · No changes are saved.</T>
    </Screen>
  );
}
