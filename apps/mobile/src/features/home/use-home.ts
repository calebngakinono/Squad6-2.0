import { useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { AppState } from "react-native";
import { loadWeekGoals } from "@/features/goals/api";
import { loadMyWorkouts, loadSquadActivity } from "@/features/history/api";
import { loadMyProgress } from "@/features/progress/api";
import { loadSquadHome } from "@/features/squads/api";
import { loadLeaderboard } from "@/features/standings/api";
import { syncImports } from "@/features/workout/import/store";
import { hydrateWorkout } from "@/features/workout/store";
import { isOffline, loadErrorMessage } from "@/lib/errors";
import { deviceToday } from "@/lib/today";

// Use the existing readers. Never fill a failed section with zeroes, another account's
// results, or a guessed "no squad". Leave local training usable during network failures.
async function readHome(userId: string) {
  const failures: { label: string; error: unknown }[] = [];
  async function read<T>(label: string, request: Promise<T>) {
    try {
      return await request;
    } catch (error) {
      failures.push({ label, error });
      return null;
    }
  }

  const [home, goals, history, activity, athletes, squads, progress] = await Promise.all([
    read("your squad", loadSquadHome(userId)),
    read("your weekly goal", loadWeekGoals()),
    read("workout history", loadMyWorkouts(28)),
    read("squad activity", loadSquadActivity(7)),
    read("athlete standings", loadLeaderboard("athletes", "city", "this_season", 0, 3)),
    read("squad standings", loadLeaderboard("squads", "city", "this_season", 0, 3)),
    read("your season", loadMyProgress()),
  ]);
  const offline = failures.some((failure) => isOffline(failure.error));
  const error = offline
    ? "You’re offline. Some updates are unavailable until you reconnect."
    : failures.length ? loadErrorMessage(failures.length > 1 ? "all updates" : failures[0].label, failures[0].error) : null;
  return { userId, home, goals, history, activity, athletes, squads, progress, error, offline };
}

export type HomeData = Awaited<ReturnType<typeof readHome>>;

export function useHome(userId: string) {
  const serial = useRef(0);
  const [data, setData] = useState<HomeData | null>(null);
  const [restored, setRestored] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [today, setToday] = useState(() => deviceToday());

  const refresh = useCallback(async (manual = true) => {
    const request = ++serial.current;
    setToday(deviceToday());
    setRefreshing(manual);
    const next = await readHome(userId);
    if (request === serial.current) {
      setData(next);
      setRefreshing(false);
    }
  }, [userId]);

  useFocusEffect(useCallback(() => {
    let focused = true;
    let midnight: ReturnType<typeof setTimeout>;
    const resume = () => {
      void refresh(false);
      void hydrateWorkout(userId).then(() => { if (focused) setRestored(userId); });
      void syncImports(userId);
      // Re-read the real schedule and the server period if Home stays open overnight.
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
      focused = false;
      serial.current++;
      sub.remove();
      clearTimeout(midnight);
    };
  }, [refresh, userId]));

  return { data: data?.userId === userId ? data : null, today, refresh, refreshing, restored: restored === userId };
}
