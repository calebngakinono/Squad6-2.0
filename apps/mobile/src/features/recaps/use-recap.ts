import { periodById, seasonOf } from "@squad-six/shared";
import { useCallback, useRef, useState } from "react";
import { loadCabinet, loadOwnerName } from "@/features/achievements/api";
import { loadCompetition } from "@/features/standings/api";
import { keepParts, part, readParts } from "@/lib/page-parts";
import { deviceToday } from "@/lib/today";
import { useShown } from "@/lib/use-page";
import { loadMySquad, loadRecap, type Owner } from "./api";
import { openingOf, seasonsSince, type Recap } from "./view";

const partsOf = (kind: Recap["kind"], userId: string, signedUp: string, season: string) => {
  const squad = kind === "squad" ? loadMySquad(userId) : null;
  return {
    recap: part("the season", loadRecap(kind, season)),
    owner: part("whose it is", squad ?? loadOwnerName({ kind, id: userId }).then((name): Owner => ({ id: userId, name, since: signedUp }))),
    cabinet: part("what was won", squad ? squad.then((of) => of && loadCabinet({ kind, id: of.id })) : loadCabinet({ kind, id: userId })),
    /** The one I am in, which has a season of its own. */
    mine: part("your squad", squad ? Promise.resolve(null) : loadMySquad(userId).catch(() => null)),
    /** Whether anybody was ranked in it, and how final its places are. */
    period: part("the standings", loadCompetition(periodById(season).endsOn).then((both) => both.find(({ id }) => id === season) ?? null)),
  };
};

type Read = Awaited<ReturnType<typeof readParts<ReturnType<typeof partsOf>>>>;

/**
 * One season after the other, mine or my squad's. It begins with the one that was asked for, or with the one to look back on, or with
 * the one that is on where there is nothing to see in that. What has been read of a season is there at once when somebody comes back
 * to it.
 */
export function useRecap(kind: Recap["kind"], userId: string, signedUp: string, asked: string | null) {
  const serial = useRef(0);
  const [today] = useState(() => deviceToday());
  const running = seasonOf(today).id;
  const [season, setSeason] = useState(() => asked ?? openingOf(today, kind === "athlete" ? deviceToday(new Date(signedUp)) : null));
  const [picked, setPicked] = useState(asked !== null);
  const [read, setRead] = useState<Record<string, Read>>({});
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(
    async (manual: boolean) => {
      const request = ++serial.current;
      setRefreshing(manual);
      const next = await readParts(partsOf(kind, userId, signedUp, season));
      if (request !== serial.current) return;
      setRefreshing(false);
      if (!picked && season !== running && next.parts.recap?.workouts === 0) return setSeason(running);
      setRead((all) => ({ ...all, [season]: { ...next, parts: all[season] ? keepParts(all[season].parts, next) : next.parts } }));
    },
    [kind, userId, signedUp, season, picked, running],
  );
  useShown(useCallback(() => void load(false), [load]));

  const page = read[season] ?? null;
  // Known from the first season that was read.
  const since = Object.values(read).find(({ parts }) => parts.owner)?.parts.owner?.since;
  return {
    season: periodById(season),
    running: season === running,
    seasons: since ? seasonsSince(deviceToday(new Date(since)), today) : [],
    page: page && { ...page.parts, error: page.error, offline: page.offline },
    pick: (id: string) => {
      setPicked(true);
      setSeason(id);
    },
    refresh: () => void load(true),
    refreshing,
  };
}
