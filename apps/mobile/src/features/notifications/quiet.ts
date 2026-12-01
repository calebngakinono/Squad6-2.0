// Quiet hours: when Squad Six keeps notifications to itself. Times are the person's own ("21:30" to
// "07:30"), read in their home time zone, and may run past midnight. Pure, so it is unit-tested.

/** Minutes since midnight from "HH:MM" or "HH:MM:SS". */
export function minutesOf(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return (h % 24) * 60 + (m || 0);
}

/** The time of day at `date` in `timeZone`, in minutes since midnight. */
export function localMinutes(date: Date, timeZone: string): number {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(date);
  const h = Number(parts.find((p) => p.type === "hour")?.value ?? 0);
  const m = Number(parts.find((p) => p.type === "minute")?.value ?? 0);
  return (h % 24) * 60 + m;
}

/** Whether `date` falls in quiet hours. Equal start and end means quiet hours are off. */
export function inQuietHours(quiet: { start: string; end: string }, date: Date, timeZone: string): boolean {
  const start = minutesOf(quiet.start);
  const end = minutesOf(quiet.end);
  if (start === end) return false;
  const now = localMinutes(date, timeZone);
  return start < end ? now >= start && now < end : now >= start || now < end;
}
