import { Stack } from "expo-router";
import { EmptyState } from "@/components/empty-state";
import { Screen } from "@/components/screen";

// The Nutrition tab. The daily dashboard lands in the next step of this branch.
export default function NutritionScreen() {
  return (
    <Screen header aboveTabBar>
      <Stack.Screen options={{ headerShown: true, title: "Nutrition" }} />
      <EmptyState title="Nutrition is on its way" message="Food logging arrives in the next build." />
    </Screen>
  );
}
