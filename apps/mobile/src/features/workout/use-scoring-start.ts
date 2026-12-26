import { useEffect, useState } from "react";
import { fetchScoringStart } from "./transport";

/** When points began to be awarded here: null when they haven't, undefined until it is known. */
export function useScoringStart(): string | null | undefined {
  const [from, setFrom] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    let live = true;
    fetchScoringStart().then(
      (at) => live && setFrom(at),
      () => {},
    );
    return () => {
      live = false;
    };
  }, []);
  return from;
}
