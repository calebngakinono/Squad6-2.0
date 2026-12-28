import { useCallback } from "react";
import { loadCompetition } from "@/features/standings/api";
import { part } from "@/lib/page-parts";
import { usePage } from "@/lib/use-page";
import { loadAchievementProgress, loadCabinet, loadMyFeatured, loadMyTeam, loadOwnerName, type CabinetOwner } from "./api";

/** This month, if it gives awards: a month of practice gives none. */
async function givingMonth(): Promise<string | null> {
  const month = (await loadCompetition()).find((p) => p.kind === "month");
  return month?.titles ? month.id : null;
}

/** Everything a trophy cabinet shows. What can still be earned is only read for my own, and for my squad's. */
export function useWall(kind: CabinetOwner["kind"], id: string, userId: string) {
  const parts = useCallback(
    (me: string) => {
      const athlete = kind === "athlete";
      const mine = athlete ? Promise.resolve(id === me) : loadMyTeam().then(({ squadId }) => squadId === id);
      const ifMine = <T>(read: () => Promise<T>) => mine.then((yes) => (yes ? read() : null));
      return {
        cabinet: part("this trophy cabinet", loadCabinet({ kind, id })),
        name: part("whose it is", loadOwnerName({ kind, id })),
        mine: part("your squad", mine),
        progress: part("how far you are", ifMine(async () => (athlete ? loadAchievementProgress() : null))),
        month: part("this month", ifMine(givingMonth)),
        featured: part("the one next to your name", ifMine(async () => (athlete ? loadMyFeatured(me) : null))),
      };
    },
    [kind, id],
  );
  return usePage(userId, parts);
}
