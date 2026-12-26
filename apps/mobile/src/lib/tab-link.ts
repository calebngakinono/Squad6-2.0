import { router, useLocalSearchParams, type Href } from "expo-router";
import { useState } from "react";
import { tabLink } from "@/theme/tabs";

// Links into a tab: "/squad?view=challenges", "/standings". Following one shows what it names, every time, and the
// tab then keeps whatever is picked there.
//
// The screen holds that choice, not the address. Expo Router 58 puts a tab's first parameters back each time the
// tab comes into view again (transitionEnd in its useScreens.js), which would undo the choice. Each link carries
// the time it was followed, so an old one coming back is not taken for a new one.

/** Opens a tab from anywhere. A screen above the tabs closes: going forward would stack a second set of tabs on it. */
export function openTab(address: string) {
  const link = tabLink(address) as Href;
  if (router.canDismiss()) router.dismissTo(link);
  else router.navigate(link);
}

/** What a tab shows: what the latest link into it named, until something else is picked. */
export function useTabChoice<T>(read: (link: Record<string, string | undefined>) => T) {
  const link = useLocalSearchParams<Record<string, string>>();
  const at = Number(link.at) || 0;
  const [choice, setChoice] = useState(() => ({ at, value: read(link) }));
  if (at > choice.at) setChoice({ at, value: read(link) });
  return [choice.value, (value: T) => setChoice((c) => ({ ...c, value }))] as const;
}
