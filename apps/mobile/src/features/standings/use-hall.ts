import { daysBetween, PERIOD_GRACE_DAYS, previousPeriod, seasonOf, type LeaderboardRow, type LeaderboardScope } from "@squad-six/shared";
import { useEffect, useRef, useState } from "react";
import { loadSquadHome } from "@/features/squads/api";
import { part } from "@/lib/page-parts";
import { deviceToday } from "@/lib/today";
import { usePage } from "@/lib/use-page";
import { loadCompetition, loadHallOfFame, loadLeaderboard, loadMyAthletePlace } from "./api";
import type { Board } from "./view";

/** My own place is looked up in this many of the latest seasons. Each one is a request. */
const LOOK_BACK = 8;
/** The seasons wait this long for it. */
const PATIENCE = 1200;

const partsOf = (userId: string) => {
  const today = deviceToday();
  const last = previousPeriod(seasonOf(today));
  // Its results become final two weeks later. A day more, because the server counts in my home time zone.
  const checking = daysBetween(last.endsOn, today) <= PERIOD_GRACE_DAYS.season + 2;
  return {
    place: part("your city", loadMyAthletePlace()),
    home: part("your squad", loadSquadHome(userId)),
    city: part("the Hall of Fame", loadHallOfFame("city")),
    country: part("the Hall of Fame", loadHallOfFame("country")),
    now: part("this season", loadCompetition()),
    last: part("last season", checking ? loadCompetition(last.endsOn) : Promise.resolve([])),
  };
};

export const useHall = (userId: string) => usePage(userId, partsOf);

/**
 * The final boards of the latest of these seasons, by season: their first places and the ones around me. Null until they have been
 * read, but not for long: what takes longer is added when it is there. One that can't be read is left out.
 */
export function useFinalBoards(board: Board, scope: LeaderboardScope | null, seasons: readonly { id: string }[]): Record<string, LeaderboardRow[]> | null {
  const [boards, setBoards] = useState<Record<string, Record<string, LeaderboardRow[]>>>({});
  const asked = useRef(new Set<string>());
  const ids = seasons.slice(0, LOOK_BACK).map(({ id }) => id).join(" ");
  const key = `${board} ${scope} ${ids}`;
  useEffect(() => {
    if (!scope || !ids || asked.current.has(key)) return;
    asked.current.add(key);
    const read: Record<string, LeaderboardRow[]> = {};
    const show = () => setBoards((others) => ({ ...others, [key]: { ...read } }));
    const patience = setTimeout(show, PATIENCE);
    void Promise.all(
      ids.split(" ").map(async (id) => {
        try {
          read[id] = await loadLeaderboard(board === "squads" ? "squads" : "athletes", scope, id, 0, 3);
        } catch {}
      }),
    ).then(() => {
      clearTimeout(patience);
      show();
    });
  }, [board, scope, ids, key]);
  return boards[key] ?? null;
}
