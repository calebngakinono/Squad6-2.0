import { useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { AppState } from "react-native";
import { keepParts, readParts, type part } from "./page-parts";
import { deviceToday } from "./today";

type Parts = Record<string, ReturnType<typeof part<unknown>>>;
type Page<P extends Parts> = Awaited<ReturnType<typeof readParts<P>>> & { userId: string; today: string };

/**
 * Runs `read` whenever what a page shows could be out of date: the page comes into view, the app comes to the front, or a new day
 * begins. Also when `read` is another one, so it has to stay the same as long as it reads the same.
 */
export function useShown(read: () => void) {
  useFocusEffect(
    useCallback(() => {
      let midnight: ReturnType<typeof setTimeout>;
      const resume = () => {
        read();
        const next = new Date();
        next.setHours(24, 0, 1, 0);
        clearTimeout(midnight);
        midnight = setTimeout(resume, next.getTime() - Date.now());
      };
      resume();
      const sub = AppState.addEventListener("change", (state) => {
        if (state === "active") resume();
        else clearTimeout(midnight);
      });
      return () => {
        sub.remove();
        clearTimeout(midnight);
      };
    }, [read]),
  );
}

/**
 * What a page in a tab shows, for one account. It is read again whenever it could be out of date: the page comes into view, the
 * app comes to the front, or a new day begins. `resumed` runs at the same moments. Both functions must stay the same ones.
 */
export function usePage<P extends Parts>(userId: string, partsOf: (userId: string) => P, resumed?: () => void) {
  const serial = useRef(0);
  const [page, setPage] = useState<Page<P> | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [today, setToday] = useState(() => deviceToday());

  const refresh = useCallback(
    async (manual = true) => {
      const request = ++serial.current;
      const day = deviceToday();
      setToday(day);
      setRefreshing(manual);
      const next = await readParts(partsOf(userId));
      if (request !== serial.current) return;
      // Yesterday's page would say that nobody has trained today.
      setPage((last) => ({ ...next, parts: last?.userId === userId && last.today === day ? keepParts(last.parts, next) : next.parts, userId, today: day }));
      setRefreshing(false);
    },
    [userId, partsOf],
  );

  useShown(
    useCallback(() => {
      void refresh(false);
      resumed?.();
    }, [refresh, resumed]),
  );

  return { data: page?.userId === userId ? { ...page.parts, error: page.error, offline: page.offline } : null, today, refresh, refreshing };
}
