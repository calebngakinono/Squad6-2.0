import { useCallback, useState } from "react";
import { loadWeekGoals } from "@/features/goals/api";
import { loadMyWorkouts, loadSquadActivity } from "@/features/history/api";
import { loadMyProgress } from "@/features/progress/api";
import { loadSquadHome } from "@/features/squads/api";
import { loadLeaderboard } from "@/features/standings/api";
import { syncImports } from "@/features/workout/import/store";
import { hydrateWorkout } from "@/features/workout/store";
import { part } from "@/lib/page-parts";
import { usePage } from "@/lib/use-page";

const parts = (userId: string) => ({
  home: part("your squad", loadSquadHome(userId)),
  goals: part("your weekly goal", loadWeekGoals()),
  history: part("workout history", loadMyWorkouts(28)),
  activity: part("squad activity", loadSquadActivity(7)),
  athletes: part("athlete standings", loadLeaderboard("athletes", "city", "this_season", 0, 3)),
  squads: part("squad standings", loadLeaderboard("squads", "city", "this_season", 0, 3)),
  progress: part("your season", loadMyProgress()),
});

export type HomeData = NonNullable<ReturnType<typeof useHome>["data"]>;

// Local training stays usable when none of this can be read.
export function useHome(userId: string) {
  const [restored, setRestored] = useState<string | null>(null);
  const resumed = useCallback(() => {
    void hydrateWorkout(userId).then(() => setRestored(userId));
    void syncImports(userId);
  }, [userId]);
  return { ...usePage(userId, parts, resumed), restored: restored === userId };
}
