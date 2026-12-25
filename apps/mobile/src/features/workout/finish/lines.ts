import type { MyWorkout } from "@squad-six/shared";
import { isKept } from "@/features/history/log";

// What a finished workout did for the week and the squad, in words. Pure, so it is unit-tested.

/** Who in the squad has trained today, now that I have. Null in a squad of one. */
export function squadTodayLine(trained: number, members: number): string | null {
  if (members < 2) return null;
  if (trained >= members) return members === 2 ? "Both of you trained today." : `All ${members} of you trained today.`;
  return trained <= 1 ? "You're the first to train today." : `${trained} of ${members} trained today.`;
}

/** The day this workout added to the week, or null when another one had counted for it already. */
export function dayAdded(history: readonly Pick<MyWorkout, "id" | "local_date" | "state">[], id: string): string | null {
  const mine = history.find((w) => w.id === id);
  if (!mine || !isKept(mine)) return null;
  return history.some((w) => w.id !== id && isKept(w) && w.local_date === mine.local_date) ? null : mine.local_date;
}
