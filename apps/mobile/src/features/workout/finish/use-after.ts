import { useEffect, useState } from "react";
import { loadAwardsOf } from "@/features/achievements/api";
import { loadWeekGoals } from "@/features/goals/api";
import { loadMyWorkouts, loadSquadActivity } from "@/features/history/api";
import { loadMyProgress } from "@/features/progress/api";
import { loadSquadHome, loadSquadPoints } from "@/features/squads/api";
import { refreshLifts } from "@/features/strength/store";

/** Null for what couldn't be read: that part of the page is left out then. */
const read = <T>(request: Promise<T>): Promise<T | null> => request.catch(() => null);

async function readAfter(userId: string, workout: { id: string; ended_at: string }) {
  const withSquad = read(loadSquadHome(userId)).then(async (home) => {
    const squad = home?.kind === "in-squad" ? home.squad : null;
    const [awards, points] = await Promise.all([read(loadAwardsOf(workout, userId, squad?.id ?? null)), squad ? read(loadSquadPoints(workout.id, squad.id)) : null]);
    return { home, squad, awards: awards ?? [], squadPoints: points ?? 0 };
  });
  const [goals, history, progress, activity, rest] = await Promise.all([read(loadWeekGoals()), read(loadMyWorkouts(28)), read(loadMyProgress()), read(loadSquadActivity(7)), withSquad, read(refreshLifts())]);
  return { me: goals?.find((g) => g.is_me) ?? null, history, progress, activity, ...rest };
}

export type After = Awaited<ReturnType<typeof readAfter>>;

/**
 * What a finished workout changed: my week, the squad's day and total, and what it earned. Read once its result is known, and
 * again if it is only scored later.
 */
export function useAfter(userId: string, workout: { id: string; ended_at: string | null } | null, result: "unknown" | "waiting" | "known"): After | null {
  const [after, setAfter] = useState<{ of: string; what: After } | null>(null);
  const id = result === "unknown" ? null : (workout?.id ?? null);
  const endedAt = workout?.ended_at ?? null;
  useEffect(() => {
    if (!id || !endedAt) return;
    let live = true;
    void readAfter(userId, { id, ended_at: endedAt }).then((what) => live && setAfter({ of: id, what }));
    return () => {
      live = false;
    };
  }, [userId, id, endedAt, result]);
  return after && after.of === id ? after.what : null;
}
