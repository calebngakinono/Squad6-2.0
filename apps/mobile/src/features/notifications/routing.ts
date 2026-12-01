import { router } from "expo-router";
import { useEffect } from "react";
import { notificationsModule } from "@/lib/notifications";

// Tapping a notification opens what it's about: a detected workout, a scored workout, the squad chat…
// Every notification carries `data.url`, an app route. Also handles the tap that launched the app.

const handled = new Set<string>();

function open(response: { notification: { request: { identifier: string; content: { data?: Record<string, unknown> } } } } | null) {
  if (!response) return;
  const id = response.notification.request.identifier;
  const url = response.notification.request.content.data?.url;
  if (handled.has(id) || typeof url !== "string" || !url.startsWith("/")) return;
  handled.add(id);
  router.push(url as Parameters<typeof router.push>[0]);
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
