import { currentAddress } from "@squad-six/shared";
import { router, useNavigationContainerRef, type Href } from "expo-router";
import { useEffect, useEffectEvent } from "react";
import { notificationsModule } from "@/lib/notifications";
import { openTab } from "@/lib/tab-link";
import { isTabAddress } from "@/theme/tabs";

// Tapping a notification opens what it's about: a detected workout, a scored workout, the squad chat…
// Every notification carries `data.url`, an app route. Also handles the tap that launched the app.

const handled = new Set<string>();

type Screens = { routes: { name: string; state?: Screens }[] };

/** Whether a screen is open, under others too. Everything in the app lies inside the router's own first route. */
const isOpen = (screens: Screens | undefined, name: string): boolean => !!screens?.routes.some((r) => r.name === name || isOpen(r.state, name));

/**
 * Opens the address a notification carries: a tab, or a screen over what's there. One that is open already, like a workout
 * under an exercise, is gone back to. A second copy would have to be left twice.
 */
export function useOpenAddress() {
  const navigation = useNavigationContainerRef();
  return (url: string) => {
    const address = currentAddress(url);
    if (isTabAddress(address)) openTab(address);
    else if (isOpen(navigation.getRootState() as Screens | undefined, address.slice(1))) router.dismissTo(address as Href);
    else router.push(address as Href);
  };
}

type Response = { notification: { request: { identifier: string; content: { data?: Record<string, unknown> } } } };

/** Mount once, inside the signed-in part of the app. */
export function useNotificationRouting(enabled: boolean) {
  const openAddress = useOpenAddress();
  const open = useEffectEvent((response: Response | null) => {
    if (!response) return;
    const id = response.notification.request.identifier;
    const url = response.notification.request.content.data?.url;
    if (handled.has(id) || typeof url !== "string" || !url.startsWith("/")) return;
    handled.add(id);
    openAddress(url);
  });
  useEffect(() => {
    const N = notificationsModule();
    if (!enabled || !N) return;
    let live = true;
    // The tap that opened the app from closed.
    void N.getLastNotificationResponseAsync()
      .then((r) => {
        if (live) open(r);
      })
      .catch(() => {});
    const sub = N.addNotificationResponseReceivedListener((r) => open(r));
    return () => {
      live = false;
      sub.remove();
    };
  }, [enabled]);
}
