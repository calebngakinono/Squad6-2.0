import type { CompetitionPeriod, LeaderboardRow, LeaderboardScope } from "@squad-six/shared";
import { useCallback, useRef, useState } from "react";
import { isOffline, loadErrorMessage } from "@/lib/errors";
import { useShown } from "@/lib/use-page";
import { loadCompetition, loadLeaderboard } from "./api";
import { periodOf, type Board } from "./view";

type Choice = { board: Board; scope: LeaderboardScope; period: string };
type Read = {
  rows: LeaderboardRow[];
  /** This many rows from the top. After them come the ones around me. */
  read: number;
  /** How long the month or season runs and what it counts for. Null for all time, and when the server didn't say. */
  competition: CompetitionPeriod | null;
};

const PAGE = 50;
/** For rows without a place. They come after all others. */
const LAST = Number.MAX_SAFE_INTEGER;

/**
 * One board of the standings. Each one that has been read stays, so going back to it shows it at once, and never another one's
 * rows under its name.
 */
export function useBoard(choice: Choice | null, today: string) {
  const [boards, setBoards] = useState<Record<string, Read>>({});
  const [failed, setFailed] = useState<{ key: string; message: string; offline: boolean } | null>(null);
  const [adding, setAdding] = useState(false);
  const pages = useRef<Record<string, number>>({});
  const { board, scope, period } = choice ?? {};
  // A new month begins with an empty board.
  const key = choice ? [board, scope, period, today.slice(0, 7)].join() : "";

  const read = useCallback(
    async (more = 0) => {
      if (!board || !scope || !period) return;
      const count = (pages.current[key] ?? 1) + more;
      const past = period !== "this_month" && period !== "this_season" ? periodOf(period, today) : null;
      try {
        const [parts, competitions] = await Promise.all([
          Promise.all(Array.from({ length: count }, (_, page) => loadLeaderboard(board === "squads" ? "squads" : "athletes", scope, period, page, PAGE))),
          loadCompetition(past?.startsOn).catch(() => []),
        ]);
        // Every page also has the rows around me. In place order, and where a place is shared as the server has them.
        const seen = new Set<string>();
        const rows = parts.flat().filter((row) => !seen.has(row.subject_id) && seen.add(row.subject_id)).sort((a, b) => (a.rank ?? LAST) - (b.rank ?? LAST));
        const id = rows[0] ? rows[0].period_id : periodOf(period, today)?.id;
        pages.current[key] = count;
        setBoards((all) => ({ ...all, [key]: { rows, read: count * PAGE, competition: competitions.find((c) => c.id === id) ?? null } }));
        setFailed(null);
      } catch (error) {
        setFailed({ key, message: loadErrorMessage("the standings", error), offline: isOffline(error) });
      }
    },
    [board, scope, period, key, today],
  );
  useShown(useCallback(() => void read(), [read]));

  return {
    data: boards[key] ?? null,
    failed: failed?.key === key ? failed : null,
    read,
    adding,
    add: async () => {
      setAdding(true);
      await read(1);
      setAdding(false);
    },
  };
}
