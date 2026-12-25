import { addDays, type MyWorkout, type WeekGoalRow } from "@squad-six/shared";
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

/**
 * My week with this day in it: the one that the server counts, or last week from its workouts (someone adds Sunday's run on
 * Monday). Null for a day before that, or when last week can't be read.
 */
export function weekOf(me: WeekGoalRow, history: readonly Pick<MyWorkout, "local_date" | "state">[] | null, day: string): WeekGoalRow | null {
  if (day >= me.week_start) return me;
  const monday = addDays(me.week_start, -7);
  if (!history || day < monday) return null;
  const days = new Set(history.filter(isKept).map((w) => w.local_date).filter((d) => d >= monday && d < me.week_start));
  return { ...me, week_start: monday, days_this_week: days.size };
}
