import type { MyWorkout, Outcome, OutcomeKind, SocialWorkoutCard } from "@squad-six/shared";
import { formatDistance } from "../workout/result-format";
import { timeFact } from "./log";

/** What can go out: every workout that was kept, once its result is known. */
const SHARED: readonly OutcomeKind[] = ["counted", "unverified", "not_counted", "in_review", "not_scored"];

/**
 * A finished workout as a Social post shows it, from what the server stored and decided. `sets` is how many each exercise had, in
 * their order: they are its own mountains.
 */
export function shareCard(
  w: Pick<MyWorkout, "activity" | "activity_name" | "active_seconds" | "local_date">,
  outcome: Outcome | null,
  { distance, sets = [] }: { distance?: number; sets?: number[] } = {},
): SocialWorkoutCard | null {
  if (!outcome || !SHARED.includes(outcome.kind)) return null;
  const { kind, points } = outcome;
  return {
    activity: w.activity,
    name: w.activity_name ?? undefined,
    active_minutes: (w.active_seconds ?? 0) / 60,
    local_date: w.local_date,
    outcome: kind === "counted" || kind === "unverified" ? kind : "other",
    points,
    distance_m: distance,
    sets: sets.length > 0 ? sets : undefined,
  };
}

type Word = { value: string; label: string; tone?: "achievement"; spoken?: string };

const of = (n: number, word: string): Word => ({ value: n.toLocaleString("en-US"), label: n === 1 ? word : `${word}s` });

/**
 * What the picture of a workout says: one thing large in its sky, the rest under its name. Points only where it earned some. How
 * many new bests there were is something only the person's own phone knows.
 */
export function posterWords(card: SocialWorkoutCard, miles: boolean, bests = 0): { figure: Word; facts: Word[] } {
  const { sets = [] } = card;
  const far = card.distance_m ? { value: formatDistance(card.distance_m, miles).split(" ")[0], label: miles ? "miles" : "kilometers" } : null;
  const earned = card.points > 0 ? of(card.points, "point") : null;
  const time = timeFact(Math.round(card.active_minutes * 60));
  const figure = far ?? earned ?? time;
  return {
    figure,
    facts: [
      time,
      earned,
      ...(sets.length > 0 ? [of(sets.length, "exercise"), of(sets.reduce((a, b) => a + b, 0), "set")] : []),
      bests > 0 ? { ...of(bests, "new best"), tone: "achievement" as const } : null,
    ].filter((word) => word !== null && word !== figure) as Word[],
  };
}
