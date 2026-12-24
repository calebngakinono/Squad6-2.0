import { layout } from "./tokens";

// Route names are shared with deep links and notifications. Only labels are presentation.
export const primaryTabs = [
  { name: "index", label: "Home", sf: { default: "house", selected: "house.fill" }, md: "home" },
  { name: "squad", label: "Squad", sf: { default: "person.3", selected: "person.3.fill" }, md: "group" },
  { name: "standings", label: "Standings", sf: { default: "trophy", selected: "trophy.fill" }, md: "trophy" },
  { name: "nutrition", label: "Nutrition", sf: { default: "fork.knife.circle", selected: "fork.knife.circle.fill" }, md: "restaurant" },
  { name: "social", label: "Social", sf: { default: "bubble.left.and.bubble.right", selected: "bubble.left.and.bubble.right.fill" }, md: "forum" },
] as const;

export function squadBadge(count: number) {
  return count > 0 ? (count > 99 ? "99+" : String(count)) : undefined;
}

// On iOS a floating bar may report only the home indicator on first layout.
// Keep the larger inset once measured. Android lays content above its own bar.
export function tabBottomInset(bottom: number, platform: string, aboveTabBar: boolean) {
  return aboveTabBar && platform === "ios" ? Math.max(bottom, layout.tabClearance) : bottom;
}
