import { addDays } from "./model";

export type WeightEntry = { local_date: string; weight_kg: number };

/** Average of the entries in the 7 days up to and including `day`, or null with none. */
export function average7(entries: readonly WeightEntry[], day: string): number | null {
  const from = addDays(day, -6);
  const inWeek = entries.filter((e) => e.local_date >= from && e.local_date <= day);
  if (inWeek.length === 0) return null;
  return Math.round((inWeek.reduce((s, e) => s + e.weight_kg, 0) / inWeek.length) * 10) / 10;
}

/** The 7-day average now against 4 weeks ago, when both exist. */
export function averageChange(entries: readonly WeightEntry[], day: string): number | null {
  const now = average7(entries, day);
  const then = average7(entries, addDays(day, -28));
  return now === null || then === null ? null : Math.round((now - then) * 10) / 10;
}
