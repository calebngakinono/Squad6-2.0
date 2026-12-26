import type { MyWorkout, Outcome, OutcomeKind, SocialWorkoutCard } from "@squad-six/shared";

/** What can go out as a card: every workout that was kept, once its result is known. */
const SHARED: readonly OutcomeKind[] = ["counted", "unverified", "not_counted", "in_review", "not_scored"];

/** A finished workout as the card a Social post shows, from what the server stored and decided. */
export function shareCard(
  w: Pick<MyWorkout, "activity" | "activity_name" | "active_seconds" | "local_date">,
  outcome: Outcome | null,
  distanceM?: number,
): { card: SocialWorkoutCard; /** In place of the points, when it earned none. */ note?: string } | null {
  if (!outcome || !SHARED.includes(outcome.kind)) return null;
  const { kind, points } = outcome;
  return {
    card: {
      activity: w.activity,
      name: w.activity_name ?? undefined,
      active_minutes: (w.active_seconds ?? 0) / 60,
      local_date: w.local_date,
      outcome: kind === "counted" || kind === "unverified" ? kind : "other",
      points,
      distance_m: distanceM,
    },
    note: kind === "in_review" ? "In review, no points yet" : kind === "counted" || kind === "unverified" ? undefined : "No points",
  };
}
