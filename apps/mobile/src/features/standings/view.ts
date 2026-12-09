import { FIRST_SEASON, MIN_RANKED_SQUAD_MEMBERS, type SquadStanding, SEP } from "@squad-six/shared";

// Display helpers for the standings screen. Pure, so they are unit-tested.

/** Seasons to offer, newest first. A season is a calendar year. */
export function seasonYears(now: Date): number[] {
  const current = Math.max(now.getFullYear(), FIRST_SEASON);
  return Array.from({ length: current - FIRST_SEASON + 1 }, (_, i) => current - i);
}

export const formatPoints = (points: number) => points.toLocaleString("en-US");

/**
 * A number short enough to sit beside others in a stat tile or row: exact up to 9,999, then "12.5K",
 * "128K", "1.2M". Always show the exact number to screen readers (formatPoints) alongside it.
 */
export function compactNumber(n: number): string {
  const abs = Math.abs(n);
  if (abs < 10_000) return n.toLocaleString("en-US");
  const [div, suffix] = abs < 1_000_000 ? [1_000, "K"] : [1_000_000, "M"];
  const v = n / div;
  // One decimal while it is short (12.5K); none from 100 up (128K), so the width stays steady.
  const shown = Math.abs(v) < 100 ? Math.floor(v * 10) / 10 : Math.floor(v);
  return `${Number.isInteger(shown) ? shown.toFixed(0) : shown.toFixed(1)}${suffix}`;
}

/** The line under a squad's name. */
export function squadSubtitle(squad: Pick<SquadStanding, "city" | "members" | "is_ranked">): string {
  const size = `${squad.members} athlete${squad.members === 1 ? "" : "s"}`;
  if (squad.is_ranked) return `${squad.city}${SEP}${size}`;
  const missing = Math.max(1, MIN_RANKED_SQUAD_MEMBERS - squad.members);
  return `${squad.city}${SEP}${size}${SEP}${missing} more ${missing === 1 ? "athlete" : "athletes"} to be ranked`;
}
