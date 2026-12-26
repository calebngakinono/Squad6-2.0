import { useState } from "react";
import { Alert } from "react-native";
import { loadWeekGoals } from "@/features/goals/api";
import { loadSquadActivity } from "@/features/history/api";
import { loadLeaderboard } from "@/features/standings/api";
import { part } from "@/lib/page-parts";
import { usePage } from "@/lib/use-page";
import { loadSquadHome } from "./api";
import { squadErrorMessage } from "./errors";

const parts = (userId: string) => ({
  home: part("your squad", loadSquadHome(userId)),
  activity: part("your squad's workouts", loadSquadActivity(14)),
  goals: part("your squad's week", loadWeekGoals()),
  board: part("your squad's place", loadLeaderboard("squads", "city", "this_season", 0, 3)),
});

/** Everything the Squad tab shows about my squad, or what I have asked for without one. */
export const useSquad = (userId: string) => usePage(userId, parts);
export type SquadData = NonNullable<ReturnType<typeof useSquad>["data"]>;

export type Act = (change: () => Promise<unknown>) => Promise<void>;

/** Asks the server for a change to the squad, says why when it refuses, and reads the squad again either way. */
export function useSquadAction(reload: () => Promise<void>): { busy: boolean; act: Act } {
  const [busy, setBusy] = useState(false);
  const act: Act = async (change) => {
    setBusy(true);
    try {
      await change();
    } catch (e) {
      Alert.alert("Couldn’t do that", squadErrorMessage(e as { message?: string } | null));
    }
    await reload();
    setBusy(false);
  };
  return { busy, act };
}
