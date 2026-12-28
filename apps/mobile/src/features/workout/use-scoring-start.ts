import { rulesAt, scoringStart, type ScoringRules, type ScoringVersion } from "@squad-six/shared";
import { useEffect, useState } from "react";
import { fetchScoringVersions } from "./transport";

function useScoringVersions(): readonly ScoringVersion[] | undefined {
  const [versions, setVersions] = useState<readonly ScoringVersion[] | undefined>(undefined);
  useEffect(() => {
    let live = true;
    fetchScoringVersions().then(
      (all) => live && setVersions(all),
      () => {},
    );
    return () => {
      live = false;
    };
  }, []);
  return versions;
}

/** When points began to be awarded here: null when they haven't, undefined until it is known. */
export function useScoringStart(): string | null | undefined {
  const versions = useScoringVersions();
  return versions && scoringStart(versions);
}

/** The rules a workout that started then is scored by: null when points hadn't begun, undefined until it is known. */
export function useRulesAt(started: number): ScoringRules | null | undefined {
  const versions = useScoringVersions();
  return versions && rulesAt(versions, new Date(started));
}
