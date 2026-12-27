import { monthOf, previousPeriod, seasonOf } from "@squad-six/shared";
import { useCallback, useState } from "react";
import { loadAwardsIn } from "@/features/achievements/api";
import { isNew, newSince } from "@/features/achievements/opened";
import { loadWeekGoals } from "@/features/goals/api";
import { loadMyWorkouts, loadSquadActivity } from "@/features/history/api";
import { loadMyProgress } from "@/features/progress/api";
import { loadRecap } from "@/features/recaps/api";
import { endOf } from "@/features/recaps/view";
import { loadSquadHome } from "@/features/squads/api";
import { loadCompetition, loadLeaderboard } from "@/features/standings/api";
import { syncImports } from "@/features/workout/import/store";
import { hydrateWorkout } from "@/features/workout/store";
import { part } from "@/lib/page-parts";
import { deviceToday } from "@/lib/today";
import { usePage } from "@/lib/use-page";

/** My last season, for as long as Home can say that it is over. */
const lookBack = async () => {
  const last = previousPeriod(seasonOf(deviceToday()));
  return isNew(endOf(last)) ? loadRecap("athlete", last.id) : null;
};

const parts = (userId: string) => {
  const home = loadSquadHome(userId);
  // Last month, and the season it belongs to: one of them may have been decided in these two weeks.
  const decided = loadCompetition(previousPeriod(monthOf(deviceToday())).endsOn);
  const awards = home.then((mine) => loadAwardsIn({ from: newSince() }, userId, mine.kind === "in-squad" ? mine.squad.id : null));
  return {
    home: part("your squad", home),
    goals: part("your weekly goal", loadWeekGoals()),
    history: part("workout history", loadMyWorkouts(28)),
    activity: part("squad activity", loadSquadActivity(7)),
    athletes: part("athlete standings", loadLeaderboard("athletes", "city", "this_season", 0, 3)),
    squads: part("squad standings", loadLeaderboard("squads", "city", "this_season", 0, 3)),
    progress: part("your season", loadMyProgress()),
    // Nobody misses these when they can't be read, so nothing is said about it.
    awards: part("what is new", awards.catch(() => [])),
    recap: part("what is new", lookBack().catch(() => null)),
    decided: part("what is new", decided.catch(() => [])),
  };
};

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
