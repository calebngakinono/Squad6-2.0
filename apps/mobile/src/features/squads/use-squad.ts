import { useEffect, useState } from "react";
import { Alert } from "react-native";
import { loadCabinet } from "@/features/achievements/api";
import { loadMyChallenges } from "@/features/challenges/api";
import { loadWeekGoals } from "@/features/goals/api";
import { loadSquadActivity } from "@/features/history/api";
import { loadLeaderboard } from "@/features/standings/api";
import { part } from "@/lib/page-parts";
import { openTab } from "@/lib/tab-link";
import { usePage } from "@/lib/use-page";
import { loadSquadHome } from "./api";
import { loadCommitments } from "./commitments-api";
import { squadErrorMessage } from "./errors";

/** Something of my squad's. Without the squad itself there is nothing to say about it: that failure is reported already. */
const ofSquad = <T>(home: ReturnType<typeof loadSquadHome>, read: (squadId: string) => Promise<T>) =>
  home.then(
    (h) => (h.kind === "in-squad" ? read(h.squad.id) : null),
    () => null,
  );

/** My squad with its people, and what they agreed on. */
const squadParts = (userId: string, home = loadSquadHome(userId)) => ({
  home: part("your squad", home),
  commitments: part("your squad's commitments", ofSquad(home, loadCommitments)),
});

const tabParts = (userId: string, home = loadSquadHome(userId)) => ({
  ...squadParts(userId, home),
  cabinet: part("your squad's trophies", ofSquad(home, (id) => loadCabinet({ kind: "squad", id }))),
  activity: part("your squad's workouts", loadSquadActivity(14)),
  goals: part("your squad's week", loadWeekGoals()),
  board: part("your squad's place", loadLeaderboard("squads", "city", "this_season", 0, 3)),
  challenges: part("this week’s challenges", loadMyChallenges()),
});

/** Everything the Squad tab shows: my squad, or what I have asked for without one, and this week's challenges. */
export const useSquad = (userId: string) => usePage(userId, tabParts);
export type SquadData = NonNullable<ReturnType<typeof useSquad>["data"]>;

/** The same squad for the pages over the tab. Somebody without one has nothing to do there and goes back to it. */
export function useMySquad(userId: string) {
  const page = usePage(userId, squadParts);
  const home = page.data?.home;
  const gone = home?.kind === "no-squad";
  useEffect(() => {
    if (gone) openTab("/squad");
  }, [gone]);
  return { ...page, squad: home?.kind === "in-squad" ? home.squad : null };
}

export type Act = (change: () => Promise<unknown>) => Promise<void>;

/** Asks the server for a change, says why when it refuses, and reads the page again either way. */
export function useSquadAction(reload: () => Promise<void>, why = squadErrorMessage): { busy: boolean; act: Act } {
  const [busy, setBusy] = useState(false);
  const act: Act = async (change) => {
    setBusy(true);
    try {
      await change();
    } catch (e) {
      Alert.alert("Couldn’t do that", why(e as { message?: string } | null));
    }
    await reload();
    setBusy(false);
  };
  return { busy, act };
}
