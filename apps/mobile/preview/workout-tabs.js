// Resolved only for the alternate preview's NativeTabs layout.
import { primaryTabs as current } from "@/theme/tabs";
export { squadBadge } from "@/theme/tabs";

export const primaryTabs = [
  current[0],
  current[1],
  { name: "strength", label: "Workout", sf: { default: "dumbbell", selected: "dumbbell.fill" }, md: "fitness_center" },
  { ...current[2], label: "Compete" },
  current[4],
];
