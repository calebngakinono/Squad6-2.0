import { z } from "zod";

/**
 * Four competition seasons a year (2026-12-17), the same calendar as the SQL functions in
 * supabase/migrations/20261217020000_four_seasons.sql:
 *
 *   Winter  Dec 1 – end of Feb (named by the year it ends: Winter 2027 = 2026-12-01 … 2027-02-28)
 *   Spring  Mar 1 – May 31 · Summer Jun 1 – Aug 31 · Fall Sep 1 – Nov 30
 *
 * Dates are plain calendar dates ("YYYY-MM-DD"). A workout belongs to the period containing its local_date
 * (the athlete's home-time-zone date when it started), so nothing here depends on the device's clock zone.
 */

export const SEASON_TYPES = ["winter", "spring", "summer", "fall"] as const;
export type SeasonType = (typeof SEASON_TYPES)[number];

export const seasonIdSchema = z.string().regex(/^\d{4}-(winter|spring|summer|fall)$/);
export const monthIdSchema = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/);
export const periodIdSchema = z.union([seasonIdSchema, monthIdSchema]);

/** Days after the end of a period before its results are final (late imports, reviews). */
export const PERIOD_GRACE_DAYS = { month: 8, season: 14 } as const;

export type Period = {
  id: string;
  kind: "month" | "season";
  name: string;
  startsOn: string;
  endsOn: string;
  seasonType?: SeasonType;
  year: number;
};

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const SEASON_NAMES: Record<SeasonType, string> = { winter: "Winter", spring: "Spring", summer: "Summer", fall: "Fall" };

const pad = (n: number) => String(n).padStart(2, "0");
const iso = (y: number, m: number, d: number) => `${y}-${pad(m)}-${pad(d)}`;
/** Days in month m (1–12) of year y, leap years included. */
const daysIn = (y: number, m: number) => new Date(Date.UTC(y, m, 0)).getUTCDate();

function parts(date: string): [number, number, number] {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!m) throw new Error(`invalid_date: ${date}`);
  return [Number(m[1]), Number(m[2]), Number(m[3])];
}

/** Adds whole days to a calendar date. */
export function addDays(date: string, days: number): string {
  const [y, m, d] = parts(date);
  const t = new Date(Date.UTC(y, m - 1, d + days));
  return iso(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate());
}

/** The Monday of a date's week: weekly goals and Fuel count from there. */
export function weekStart(date: string): string {
  const [y, m, d] = parts(date);
  return addDays(date, -((new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7));
}

/** Whole days from a to b (b − a). */
export function daysBetween(a: string, b: string): number {
  const [ay, am, ad] = parts(a);
  const [by, bm, bd] = parts(b);
  return Math.round((Date.UTC(by, bm - 1, bd) - Date.UTC(ay, am - 1, ad)) / 86_400_000);
}

export function seasonTypeOf(date: string): SeasonType {
  const m = parts(date)[1];
  if (m === 12 || m <= 2) return "winter";
  if (m <= 5) return "spring";
  if (m <= 8) return "summer";
  return "fall";
}

export function seasonOf(date: string): Period {
  const [y, m] = parts(date);
  const type = seasonTypeOf(date);
  const year = m === 12 ? y + 1 : y;
  const startMonth = m - (m % 3) || 12; // Dec, Mar, Jun, Sep
  const startYear = m <= 2 ? y - 1 : y;
  const start = iso(startYear, startMonth, 1);
  const endMonth = ((startMonth + 1) % 12) + 1;
  const endYear = startMonth === 12 ? startYear + 1 : startYear;
  return { id: `${year}-${type}`, kind: "season", name: `${SEASON_NAMES[type]} ${year}`, seasonType: type, year,
           startsOn: start, endsOn: iso(endYear, endMonth, daysIn(endYear, endMonth)) };
}

export function monthOf(date: string): Period {
  const [y, m] = parts(date);
  return { id: `${y}-${pad(m)}`, kind: "month", name: `${MONTHS[m - 1]} ${y}`, year: y,
           startsOn: iso(y, m, 1), endsOn: iso(y, m, daysIn(y, m)) };
}

/** The period with this id ("2027-winter" or "2027-01"). Throws on anything else. */
export function periodById(id: string): Period {
  const month = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(id);
  if (month) return monthOf(`${month[1]}-${month[2]}-01`);
  const season = /^(\d{4})-(winter|spring|summer|fall)$/.exec(id);
  if (!season) throw new Error(`invalid_period: ${id}`);
  const y = Number(season[1]);
  const start = { winter: iso(y - 1, 12, 1), spring: iso(y, 3, 1), summer: iso(y, 6, 1), fall: iso(y, 9, 1) }[season[2] as SeasonType];
  return seasonOf(start);
}

/** The period as a headline: "Winter ’27", or for a month only its name. */
export const periodTitle = ({ seasonType, year, name }: Period): string => (seasonType ? `${SEASON_NAMES[seasonType]} ’${pad(year % 100)}` : name.split(" ")[0]);

export const previousPeriod = (p: Period): Period => (p.kind === "month" ? monthOf : seasonOf)(addDays(p.startsOn, -1));
export const nextPeriod = (p: Period): Period => (p.kind === "month" ? monthOf : seasonOf)(addDays(p.endsOn, 1));

/** Today's calendar date in a time zone (e.g. the athlete's home time zone). */
export function localDateIn(timeZone: string, at: Date = new Date()): string {
  const f = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" });
  const get = (t: string) => f.formatToParts(at).find((p) => p.type === t)!.value;
  return `${get("year")}-${get("month")}-${get("day")}`;
}

/** When a period's results are final: its last day over in the latest time zone (UTC−12), plus the grace days. */
export function periodFinalAt(p: Period): Date {
  const [y, m, d] = parts(addDays(p.endsOn, 1 + PERIOD_GRACE_DAYS[p.kind]));
  return new Date(Date.UTC(y, m - 1, d, 12));
}

/** How far through a period `today` is: days left after today, and progress 0–1. */
export function periodProgress(p: Period, today: string): { daysLeft: number; progress: number; status: "upcoming" | "active" | "over" } {
  const total = daysBetween(p.startsOn, p.endsOn) + 1;
  if (today < p.startsOn) return { daysLeft: total - 1, progress: 0, status: "upcoming" };
  if (today > p.endsOn) return { daysLeft: 0, progress: 1, status: "over" };
  return { daysLeft: daysBetween(today, p.endsOn), progress: (daysBetween(p.startsOn, today) + 1) / total, status: "active" };
}
