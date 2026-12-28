import type { SocialSquad } from "@squad-six/shared";
import { useCallback } from "react";
import { loadCabinet } from "@/features/achievements/api";
import { loadSquadPage } from "@/features/social/api";
import { part } from "@/lib/page-parts";
import { usePage } from "@/lib/use-page";
import { loadStanding } from "./api";
import { loadCommitments } from "./commitments-api";

/** A squad closes when its last athlete leaves. An address can also be wrong from the start. */
const orGone = (e: unknown): "gone" => {
  if ((e as Error | null)?.message === "squad_not_found") return "gone";
  throw e;
};

/** Everything a squad's page shows to somebody who isn't in it, and where they stand with it. */
export function usePublicPage(squadId: string, userId: string) {
  const parts = useCallback(
    (me: string) => ({
      squad: part<SocialSquad | "gone">("this squad", loadSquadPage(squadId).catch(orGone)),
      standing: part("where you stand with this squad", loadStanding(me, squadId)),
      cabinet: part("its trophies", loadCabinet({ kind: "squad", id: squadId })),
      agreed: part("what this squad agrees on", loadCommitments(squadId)),
    }),
    [squadId],
  );
  return usePage(userId, parts);
}
