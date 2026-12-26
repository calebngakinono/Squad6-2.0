import { FIRST_SEASON_ID, MIN_RANKED_SQUAD_MEMBERS, periodById, previousPeriod, seasonOf, SEP, type LeaderboardRow } from "@squad-six/shared";

// Display helpers for the standings screen. Pure, so they are unit-tested.

/** The period filter: the four standard choices, then finished seasons newest first (the archive). */
export function periodOptions(today: string): { value: string; label: string }[] {
  const options = [
    { value: "this_month", label: "This month" },
    { value: "last_month", label: "Last month" },
    { value: "this_season", label: "This season" },
    { value: "all_time", label: "All time" },
  ];
  const first = periodById(FIRST_SEASON_ID);
  for (let s = previousPeriod(seasonOf(today)); s.startsOn >= first.startsOn; s = previousPeriod(s)) {
    options.push({ value: s.id, label: s.name });
  }
  return options;
}

/** Movement since yesterday: "▲ 2" / "▼ 1", with words for screen readers. Null when there is nothing to show. */
export function movement(rank: number | null, previous: number | null): { text: string; label: string } | null {
  if (rank === null) return null;
  if (previous === null) return null;
  const d = previous - rank;
  if (d === 0) return null;
  const n = Math.abs(d);
  return d > 0
    ? { text: `▲ ${n}`, label: `up ${n} ${n === 1 ? "place" : "places"} since yesterday` }
    : { text: `▼ ${n}`, label: `down ${n} ${n === 1 ? "place" : "places"} since yesterday` };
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
/** What the squad lines need (from the old squad_standings rows or the new leaderboard rows). */
type SquadLineInput = { city: string | null; members: number | null; is_ranked: boolean };

export function squadSubtitle(squad: SquadLineInput): string {
  const members = squad.members ?? 0;
  const size = `${members} athlete${members === 1 ? "" : "s"}`;
  if (squad.is_ranked) return squad.city ? `${squad.city}${SEP}${size}` : size;
  const missing = Math.max(1, MIN_RANKED_SQUAD_MEMBERS - members);
  return `${squad.city ? `${squad.city}${SEP}` : ""}${size}${SEP}${missing} more ${missing === 1 ? "athlete" : "athletes"} to be ranked`;
}

/** Where my squad stands, for its own page: "#2 in Las Vegas", and what it takes to get further. Every number is the server's. */
export function squadPlace(row: Pick<LeaderboardRow, "rank" | "is_ranked" | "city" | "points" | "points_to_next">): { place: string | null; points: string } {
  const points = `${formatPoints(row.points)} ${row.points === 1 ? "point" : "points"}`;
  if (!row.is_ranked || !row.rank) return { place: null, points: `${points} so far` };
  const city = row.city?.split(",")[0].trim();
  return {
    place: city ? `#${row.rank} in ${city}` : `#${row.rank}`,
    points: row.rank > 1 && row.points_to_next ? `${points}, ${formatPoints(row.points_to_next)} more to move up` : points,
  };
}

/** What a row needs for the "your place" card. */
export type PlaceRow = { rank: number | null; name: string; points: number; mine: boolean };

/**
 * Where I stand on a board, from the server's ranked rows: my rank and points and either my lead over
 * second place or the gap to the one just above me. Null when I'm not ranked on it.
 */
export type MyPlace =
  | { rank: number; points: number; kind: "lead"; by: number; over: string | null }
  | { rank: number; points: number; kind: "chase"; gap: number; ahead: string; aheadRank: number };

export function myPlace(rows: PlaceRow[]): MyPlace | null {
  const ranked = rows.filter((r): r is PlaceRow & { rank: number } => r.rank !== null).sort((a, b) => a.rank - b.rank);
  const i = ranked.findIndex((r) => r.mine);
  if (i < 0) return null;
  const me = ranked[i];
  if (i === 0) {
    const next = ranked[1];
    return { rank: me.rank, points: me.points, kind: "lead", by: next ? me.points - next.points : 0, over: next?.name ?? null };
  }
  const above = ranked[i - 1];
  // Tied places share a rank; one point more passes them.
  return { rank: me.rank, points: me.points, kind: "chase", gap: Math.max(0, above.points - me.points) + 1, ahead: above.name, aheadRank: above.rank };
}

/** A squad's short line under its name: its size, plus the city when the board spans more than one. */
export function squadLine(squad: SquadLineInput, showCity: boolean): string {
  const members = squad.members ?? 0;
  const size = `${members} athlete${members === 1 ? "" : "s"}`;
  if (!squad.is_ranked) {
    const missing = Math.max(1, MIN_RANKED_SQUAD_MEMBERS - members);
    return `${missing} more ${missing === 1 ? "athlete" : "athletes"} to be ranked`;
  }
  return showCity && squad.city ? `${squad.city}${SEP}${size}` : size;
}
