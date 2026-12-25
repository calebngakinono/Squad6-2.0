import { layout } from "./tokens";

// Route names are shared with deep links and notifications. Only labels are presentation.
export const primaryTabs = [
  { name: "index", label: "Home", sign: "home" },
  { name: "squad", label: "Squad", sign: "squad" },
  { name: "standings", label: "Standings", sign: "standings" },
  { name: "nutrition", label: "Nutrition", sign: "nutrition" },
  { name: "social", label: "Social", sign: "social" },
] as const;

export function squadBadge(count: number) {
  return count > 0 ? (count > 99 ? "99+" : String(count)) : undefined;
}

// On iOS a floating bar may report only the home indicator on first layout.
// Keep the larger inset once measured. Android lays content above its own bar.
export function tabBottomInset(bottom: number, platform: string, aboveTabBar: boolean) {
  return aboveTabBar && platform === "ios" ? Math.max(bottom, layout.tabClearance) : bottom;
}
