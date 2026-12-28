import { daysBetween, monthOf, PERIOD_GRACE_DAYS, previousPeriod } from "@squad-six/shared";
import { useCallback } from "react";
import { loadCompetition, loadMyAthletePlace } from "@/features/standings/api";
import { part } from "@/lib/page-parts";
import { deviceToday } from "@/lib/today";
import { usePage } from "@/lib/use-page";
import { loadFullMonths, loadMonthlyAwards, loadMonthlyGoals, loadMyTeam } from "./api";
import { placesOf, readSince, type Area } from "./month";

/** The awards of every month in my city, my country and the place a link names, and the full months in my squad. */
export function useMonths(userId: string, given: Area | null, asked?: string) {
  const parts = useCallback(
    (me: string) => {
      const today = deviceToday();
      const since = readSince(today, asked);
      const last = previousPeriod(monthOf(today));
      // Its awards come eight days later. A day or two more, because the server counts in my home time zone.
      const checking = daysBetween(last.endsOn, today) <= PERIOD_GRACE_DAYS.month + 2;
      const place = loadMyAthletePlace();
      return {
        place: part("your city", place),
        awards: part("the awards", place.then((mine) => loadMonthlyAwards(placesOf(mine, given, []).map(({ value }) => value), since))),
        team: part("your squad", loadMyTeam().then(async ({ squadId, ids }) => ({ squadId, full: await loadFullMonths(ids.length > 0 ? ids : [me], squadId, since) }))),
        goals: part("the awards", loadMonthlyGoals()),
        now: part("this month", loadCompetition()),
        last: part("last month", checking ? loadCompetition(last.endsOn) : Promise.resolve([])),
      };
    },
    [given, asked],
  );
  return usePage(userId, parts);
}
