import { layout } from "./tokens";

// Route names are shared with deep links and notifications. Only labels are presentation.
export const primaryTabs = [
  { name: "index", label: "Home", sign: "home" },
  { name: "squad", label: "Squad", sign: "squad" },
  { name: "standings", label: "Standings", sign: "standings" },
  { name: "nutrition", label: "Nutrition", sign: "nutrition" },
  { name: "social", label: "Social", sign: "social" },
] as const;

/** Whether an address ("/squad?view=challenges", "squadsix://squad") is one of the tabs, not a screen over them. */
export function isTabAddress(address: string) {
  const path = address.replace(/^[a-z][\w+.-]*:\/*/i, "/").split(/[?#]/, 1)[0];
  return primaryTabs.some(({ name }) => path === (name === "index" ? "/" : `/${name}`));
}

/** A link into a tab, marked with the time it was followed (see lib/tab-link). Other addresses stay as they are. */
export function tabLink(address: string, now = Date.now()) {
  return isTabAddress(address) ? `${address}${address.includes("?") ? "&" : "?"}at=${now}` : address;
}

export function squadBadge(count: number) {
  return count > 0 ? (count > 99 ? "99+" : String(count)) : undefined;
}

// On iOS a floating bar may report only the home indicator on first layout.
// Keep the larger inset once measured. Android lays content above its own bar.
// `extra`: what stands above the tab bar at the moment, besides the screen (components/above-tabs).
export function tabBottomInset(bottom: number, platform: string, aboveTabBar: boolean, extra = 0) {
  if (!aboveTabBar) return bottom;
  return platform === "ios" ? Math.max(bottom, layout.tabClearance + extra) : bottom + extra;
}
