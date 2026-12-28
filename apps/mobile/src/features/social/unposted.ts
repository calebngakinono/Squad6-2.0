import { addDays, scoringStart, workoutOutcome } from "@squad-six/shared";
import { useCallback, useState } from "react";
import { loadMyWorkouts } from "@/features/history/api";
import { workoutName } from "@/features/history/log";
import { shareCard } from "@/features/history/share-card";
import { summarize } from "@/features/strength/history";
import { fetchScoringVersions } from "@/features/workout/transport";
import { supabase } from "@/lib/supabase";
import { deviceToday } from "@/lib/today";
import { useShown } from "@/lib/use-page";
import type { Attachment } from "./compose";

export type Unposted = Extract<Attachment, { kind: "workout" }> & {
  /** What was trained in it, as in my own log. The post itself doesn't say that. */
  name: string;
  endedAt: string | null;
};

/** How far back somebody still wants to tell about a workout, and how many are worth choosing from. */
const DAYS = 14;
const MOST = 6;

/** My latest workouts that aren't on Social yet, newest first, each with the card its post would show. */
export async function loadUnposted(): Promise<Unposted[]> {
  const since = addDays(deviceToday(), -DAYS);
  const latest = (await loadMyWorkouts(20)).filter((w) => w.local_date >= since);
  if (latest.length === 0) return [];
  const [posted, versions] = await Promise.all([
    supabase.from("social_posts").select("workout_session_id").in("workout_session_id", latest.map((w) => w.id)).is("deleted_at", null),
    fetchScoringVersions(),
  ]);
  if (posted.error) throw posted.error;
  const out = new Set(posted.data.map((p) => p.workout_session_id));
  const open = latest.filter((w) => !out.has(w.id)).slice(0, MOST);
  if (open.length === 0) return [];
  const logged = await supabase.from("strength_sets").select("id, session_id, exercise, reps, duration_s, weight_kg, effective_at").in("session_id", open.map((w) => w.id)).is("deleted_at", null);
  if (logged.error) throw logged.error;
  const lifted = new Map(summarize(logged.data).workouts.map((w) => [w.sessionId, w]));
  const scoringFrom = scoringStart(versions);
  return open.flatMap((w) => {
    const outcome = workoutOutcome({ state: w.state, startedAt: w.started_at, endedAt: w.ended_at, score: w.workout_scores, scoringFrom, now: new Date() });
    const gym = lifted.get(w.id);
    const card = shareCard(w, outcome, { sets: gym?.exercises.map((e) => e.sets.length) });
    return card ? [{ kind: "workout" as const, id: w.id, card, name: workoutName(w, gym), endedAt: w.ended_at }] : [];
  });
}

/** Read again whenever the page is shown. Nobody needs to know when that fails: there is just none to choose. */
export function useUnposted(): readonly Unposted[] {
  const [workouts, setWorkouts] = useState<readonly Unposted[]>([]);
  useShown(
    useCallback(() => {
      loadUnposted().then(setWorkouts, () => {});
    }, []),
  );
  return workouts;
}

/** So long after a workout the feed asks for it. */
const FRESH = 12 * 3_600_000;
export const justFinished = (workouts: readonly Unposted[], now: Date) => workouts.find((w) => w.endedAt !== null && now.getTime() - Date.parse(w.endedAt) < FRESH) ?? null;
