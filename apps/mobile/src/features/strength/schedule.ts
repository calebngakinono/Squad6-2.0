import { andList } from "@squad-six/shared";

// Where the week stands for the training program, so it can open straight on the right
// thing: the first session, today's session, a rest day, done for today, a missed day, or a return after a
// break. Pure (dates in, a state out), so every case is unit-tested. Nothing here changes the plan's order:
// a missed day is never skipped, the next session simply waits (docs/training-programming.md, "Schedule").

export type DayKind = "first" | "train" | "rest" | "done" | "missed" | "returning";

export type ProgramDay = {
  kind: DayKind;
  /** Scheduled weekdays (0 = Sunday) that passed since the last session without one. */
  missed: number[];
  /** The next scheduled weekday from tomorrow, or null when any day is fine. */
  nextWeekday: number | null;
  /** Whole days since the last finished gym workout (null before the first). */
  daysSinceLast: number | null;
};

/** After this long without a gym workout, the program eases back in (product rule; see the doc). */
export const RETURNING_AFTER_DAYS = 14;

const DAY_MS = 86_400_000;
const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const daysBetween = (a: Date, b: Date) => Math.round((startOfDay(b).getTime() - startOfDay(a).getTime()) / DAY_MS);

export const WEEKDAY_LABEL = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] as const;
export const WEEKDAY_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

/**
 * @param weekdays the days chosen in the setup (empty or undefined: any day)
 * @param finishes when each gym workout finished, ms (any order)
 * @param setupAt when the program was set up, or its latest session started, ms
 */
export function programDay(p: { weekdays?: readonly number[]; finishes: readonly number[]; setupAt: number; now: Date }): ProgramDay {
  const days = new Set(p.weekdays ?? []);
  const anyDay = days.size === 0;
  const today = startOfDay(p.now);
  const last = p.finishes.length ? new Date(Math.max(...p.finishes)) : null;
  const daysSinceLast = last ? daysBetween(last, p.now) : null;

  let nextWeekday: number | null = null;
  if (!anyDay) for (let k = 1; k <= 7 && nextWeekday === null; k++) if (days.has((today.getDay() + k) % 7)) nextWeekday = (today.getDay() + k) % 7;

  // Scheduled days strictly between the last session (or the setup) and today.
  const from = startOfDay(new Date(Math.max(last?.getTime() ?? 0, p.setupAt)));
  const missed: number[] = [];
  if (!anyDay) {
    for (let d = new Date(from.getTime() + DAY_MS); d < today && missed.length < 7; d = new Date(d.getTime() + DAY_MS)) {
      if (days.has(d.getDay())) missed.push(d.getDay());
    }
  }

  const base = { missed, nextWeekday, daysSinceLast };
  if (daysSinceLast === 0) return { kind: "done", ...base };
  if (daysSinceLast !== null && daysSinceLast >= RETURNING_AFTER_DAYS) return { kind: "returning", ...base };
  if (!last && missed.length === 0) return { kind: "first", ...base };
  if (missed.length > 0) return { kind: "missed", ...base };
  if (anyDay || days.has(today.getDay())) return { kind: "train", ...base };
  return { kind: "rest", ...base };
}

/** What to know about the next session, said under its name. Nothing on a plain training day. */
export function dayLine(d: ProgramDay, now: Date): string | null {
  const next = d.nextWeekday === null ? null : d.nextWeekday === (now.getDay() + 1) % 7 ? "tomorrow" : `on ${WEEKDAY_LABEL[d.nextWeekday]}`;
  switch (d.kind) {
    case "first":
      return "Your first session.";
    case "train":
      return null;
    case "rest":
      return next ? `Rest day. This one is ${next}.` : "Rest day.";
    case "done":
      return next ? `Done for today. This one is ${next}.` : "Done for today. This one is next.";
    case "missed": {
      const days = andList([...new Set(d.missed)].map((w) => WEEKDAY_LABEL[w]));
      return `You missed ${days}. No problem, this one waited for you.`;
    }
    case "returning":
      return `Welcome back. It's been ${d.daysSinceLast} days, so ease in.`;
  }
}

/**
 * The dates the next `count` sessions fall on: the coming training days in order, starting with today when it is one and
 * nothing has been finished yet. Empty when any day will do.
 */
export function comingDays(p: { weekdays?: readonly number[]; count: number; finishes: readonly number[]; now: Date }): Date[] {
  const days = new Set(p.weekdays ?? []);
  const out: Date[] = [];
  if (days.size === 0) return out;
  const today = startOfDay(p.now);
  const trained = p.finishes.some((at) => daysBetween(new Date(at), p.now) === 0);
  for (let k = trained ? 1 : 0; out.length < p.count; k++) {
    const day = new Date(today.getFullYear(), today.getMonth(), today.getDate() + k);
    if (days.has(day.getDay())) out.push(day);
  }
  return out;
}

/** "Today", "Tomorrow" or the short weekday, for a day within the coming week. */
export function dayName(day: Date, now: Date): string {
  const ahead = daysBetween(now, day);
  return ahead === 0 ? "Today" : ahead === 1 ? "Tomorrow" : WEEKDAY_SHORT[day.getDay()];
}

/**
 * The sessions in the order they come up, from the next one round, each with the day it falls on (null when any day will
 * do). A missed day never skips a session, so the days follow the sessions, not the other way round.
 */
export function comingSessions<S>(p: { sessions: readonly S[]; next: number; weekdays?: readonly number[]; finishes: readonly number[]; now: Date }) {
  const count = p.sessions.length;
  const days = comingDays({ ...p, count });
  return Array.from({ length: count }, (_, k) => {
    const index = (p.next + k) % count;
    return { index, session: p.sessions[index], date: days[k] ?? null, day: days[k] ? dayName(days[k], p.now) : null };
  });
}

/**
 * The seven days ahead, each with the coming session that falls on it (its place in `coming`), or null on a rest day.
 * From today, or from tomorrow once today is trained. Empty when the sessions have no days of their own.
 */
export function weekAhead(p: { coming: readonly { date: Date | null }[]; finishes: readonly number[]; now: Date }): { date: Date; name: string; at: number | null }[] {
  if (p.coming.length === 0 || p.coming.some((c) => !c.date)) return [];
  const today = startOfDay(p.now);
  const from = p.finishes.some((at) => daysBetween(new Date(at), p.now) === 0) ? 1 : 0;
  const week = Array.from({ length: 7 }, (_, k) => {
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() + from + k);
    const at = p.coming.findIndex((c) => c.date!.getTime() === date.getTime());
    return { date, name: from + k === 0 ? "Today" : WEEKDAY_SHORT[date.getDay()], at: at < 0 ? null : at };
  });
  // Fewer weekdays than sessions (a setup from before days were asked): a week can't show them all.
  return week.filter((d) => d.at !== null).length === p.coming.length ? week : [];
}

/** Training days spread out as evenly as possible across the week, for pre-selecting the days question. */
export function suggestedWeekdays(days: number): number[] {
  const byCount: Record<number, number[]> = { 1: [1], 2: [1, 4], 3: [1, 3, 5], 4: [1, 2, 4, 5], 5: [1, 2, 3, 5, 6], 6: [1, 2, 3, 4, 5, 6], 7: [0, 1, 2, 3, 4, 5, 6] };
  return byCount[Math.min(7, Math.max(1, Math.round(days)))];
}
