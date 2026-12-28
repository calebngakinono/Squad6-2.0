import { localDateIn, seasonOf } from "@squad-six/shared";

/**
 * Today's calendar date on this phone ("YYYY-MM-DD"). For labels only: the server decides which month and
 * season a workout counts in, by the athlete's home time zone (docs/scoring-proposal.md §11).
 */
export const deviceToday = (at: Date = new Date()) => localDateIn(Intl.DateTimeFormat().resolvedOptions().timeZone, at);

/** The competition season today ("Winter 2027"), for headings. */
export const currentSeason = (at: Date = new Date()) => seasonOf(deviceToday(at));
