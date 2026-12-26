import { addDays, type MyWorkout, type WeekGoalRow } from "@squad-six/shared";
import { isKept } from "@/features/history/log";

// What a finished workout did for the week. Pure, so it is unit-tested.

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
