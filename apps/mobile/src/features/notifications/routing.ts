import { currentAddress } from "@squad-six/shared";
import { router, type Href } from "expo-router";
import { useEffect } from "react";
import { notificationsModule } from "@/lib/notifications";
import { openTab } from "@/lib/tab-link";
import { isTabAddress } from "@/theme/tabs";

// Tapping a notification opens what it's about: a detected workout, a scored workout, the squad chat…
// Every notification carries `data.url`, an app route. Also handles the tap that launched the app.

const handled = new Set<string>();

/** Opens the address a notification carries: a tab, or a screen over what's there. */
export function openAddress(url: string) {
  const address = currentAddress(url);
  if (isTabAddress(address)) openTab(address);
  else router.push(address as Href);
}

function open(response: { notification: { request: { identifier: string; content: { data?: Record<string, unknown> } } } } | null) {
  if (!response) return;
  const id = response.notification.request.identifier;
  const url = response.notification.request.content.data?.url;
  if (handled.has(id) || typeof url !== "string" || !url.startsWith("/")) return;
  handled.add(id);
  openAddress(url);
}

/** Mount once, inside the signed-in part of the app. */
export function useNotificationRouting(enabled: boolean) {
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
    const sub = N.addNotificationResponseReceivedListener(open);
    return () => {
      live = false;
      sub.remove();
    };
  }, [enabled]);
}
