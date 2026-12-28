import {
  FIRST_SEASON_ID,
  joinParts,
  MIN_RANKED_SQUAD_MEMBERS,
  monthOf,
  periodById,
  previousPeriod,
  seasonOf,
  type CompetitionPeriod,
  type LeaderboardRow,
  type LeaderboardScope,
  type Period,
  type StandingsPlace,
} from "@squad-six/shared";

// Display helpers for the standings. Pure, so they are unit-tested. Places, points and gaps are the server's.

export type Board = "squads" | "people";
/** Where my squad is ranked and where I am, and whether I am in a squad. */
export type Mine = Record<Board, StandingsPlace | null> & { inSquad: boolean };
/** What a link names or somebody picked. Any of it can be missing, or be something this board doesn't have. */
export type Asked = { board?: string; scope?: string };

/** What a line of a board says. Its points are missing only where a title doesn't have them. */
export type Entry = Pick<LeaderboardRow, "subject_id" | "rank" | "name" | "avatar_path" | "city" | "is_me" | "previous_rank"> & { points: number | null };

export const nameOf = (row: Entry, squads: boolean) => (squads ? row.name?.trim() || "Squad" : row.is_me ? "You" : row.name?.trim() || "Athlete");

/** The board to show: my squad's in my city, unless something else is asked for. `scope` is null without a city and a squad. */
export function boardOf(asked: Asked, mine: Mine) {
  const board: Board = asked.board === "squads" || asked.board === "people" ? asked.board : mine.inSquad ? "squads" : "people";
  const at = mine[board];
  const places: { value: LeaderboardScope; label: string }[] = [
    ...(board === "people" && mine.inSquad ? [{ value: "squad" as const, label: "My squad" }] : []),
    ...(at ? [{ value: "city" as const, label: at.city }, { value: "country" as const, label: at.country }] : []),
  ];
  const place = places.find((p) => p.value === (asked.scope ?? "city")) ?? places[0];
  return { board, places, scope: place?.value ?? null, area: place ? areaOf(place) : null };
}

/** The same with the name that the board's own rows have for its place: a month or season that is over was ranked in the city I, or my squad, had then. */
export function placedBy<Chosen extends ReturnType<typeof boardOf>>(chosen: Chosen, [row]: readonly LeaderboardRow[]): Chosen {
  const { scope } = chosen;
  const label = row && (scope === "city" ? row.city : scope === "country" ? row.country : null);
  if (!scope || !label) return chosen;
  return { ...chosen, places: chosen.places.map((p) => (p.value === scope ? { ...p, label } : p)), area: areaOf({ value: scope, label }) };
}

/** The place inside a sentence: "in your squad", "in Denver", "in the United States". */
export const areaOf = ({ value, label }: { value: LeaderboardScope; label: string }) =>
  value === "squad" ? "your squad" : value === "country" && /^(United|Netherlands|Philippines|Bahamas|Gambia|Maldives|Seychelles|Comoros)\b|Republic|Islands$/.test(label) ? `the ${label}` : label;

/** The seasons that are over, the latest first. */
export function pastSeasons(today: string): Period[] {
  const first = periodById(FIRST_SEASON_ID), past = [];
  for (let s = previousPeriod(seasonOf(today)); s.startsOn >= first.startsOn; s = previousPeriod(s)) past.push(s);
  return past;
}

const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;

/** The period filter: the four standard choices, then the seasons that are over. A month further back is there while it is `chosen`. */
export const periodOptions = (today: string, chosen = ""): { value: string; label: string }[] => [
  { value: "this_month", label: "This month" },
  { value: "last_month", label: "Last month" },
  ...(MONTH.test(chosen) ? [{ value: chosen, label: periodById(chosen).name }] : []),
  { value: "this_season", label: "This season" },
  { value: "all_time", label: "All time" },
  ...pastSeasons(today).map(({ id, name }) => ({ value: id, label: name })),
];

/** The month or season a choice stands for today. Null for all time. */
export function periodOf(choice: string, today: string): Period | null {
  if (choice === "all_time") return null;
  if (choice === "this_season") return seasonOf(today);
  if (choice === "this_month") return monthOf(today);
  return choice === "last_month" ? previousPeriod(monthOf(today)) : periodById(choice);
}

/** The choice for what a link names. The award of a month says "2026-11", which is "last month" in December. */
export function choiceOf(asked: string | undefined, today: string): string {
  if (!asked) return "this_season";
  const choice = periodOptions(today).find(({ value }) => value === asked || periodOf(value, today)?.id === asked)?.value;
  if (choice) return choice;
  return MONTH.test(asked) && asked < monthOf(today).id && asked >= monthOf(periodById(FIRST_SEASON_ID).startsOn).id ? asked : "this_season";
}

/** "Dec 14", or "December 14" in a sentence. */
export const dayOf = (at: string, month: "short" | "long" = "short") => new Date(at).toLocaleDateString("en-US", { month, day: "numeric", timeZone: "UTC" });

/** Where a month or season is. Practice has an end but no countdown, because nothing is decided then. */
export function statusOf(period: CompetitionPeriod): string | null {
  const { kind, status, ranked, titles, days_left: left } = period;
  const practice = ranked === false;
  const none = ranked && titles === false && `No titles this ${kind}`;
  if (status === "final") return joinParts(practice && "Practice", "Final results", none);
  if (status === "closing") return joinParts(practice && "Practice", `Provisional until ${dayOf(period.final_at)}`, none);
  if (status === "upcoming") return `Starts ${dayOf(period.starts_on)}`;
  if (practice) return `Practice until ${dayOf(period.ends_on)}`;
  const opening = kind === "season" && period.today === period.starts_on;
  return joinParts(left === 0 ? "Last day" : opening ? "Opening day" : `${left} ${left === 1 ? "day" : "days"} left`, none);
}

/** Places gained or lost since yesterday. Null when there is nothing to say. */
export function movementOf({ rank, previous_rank: before }: Pick<Entry, "rank" | "previous_rank">): { up: boolean; places: number; words: string } | null {
  if (rank === null || before === null || rank === before) return null;
  const places = Math.abs(before - rank);
  return { up: rank < before, places, words: `${rank < before ? "Up" : "Down"} ${places} ${places === 1 ? "place" : "places"} since yesterday` };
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

/** Why a row has no place, and what would give it one. `over` names a period that has ended. */
export function whyUnranked({ members, points }: Pick<LeaderboardRow, "members" | "points">, over: string | null): string {
  const missing = MIN_RANKED_SQUAD_MEMBERS - (members ?? MIN_RANKED_SQUAD_MEMBERS);
  if (missing > 0 && !over) return `${missing} more ${missing === 1 ? "athlete" : "athletes"} to be ranked`;
  if (points === 0) return over ? `No points in ${over}` : members === null ? "One counted workout puts you on the board" : "No points yet";
  return missing > 0 ? `Fewer than ${MIN_RANKED_SQUAD_MEMBERS} athletes` : "Hidden from the rankings";
}

type Rival = { row: LeaderboardRow; words: string };
export type Race = {
  me: LeaderboardRow;
  /** Who is next above me, and what it takes to pass them. Without a `row` they are further up than what has been read. */
  ahead: { row: LeaderboardRow | null; words: string } | null;
  behind: Rival | null;
  /** Somebody I share my place with. */
  level: LeaderboardRow | null;
  /** How far I am from the one behind me to the one ahead, 0 to 1. Null unless both are there. */
  at: number | null;
};

/**
 * My place between the two next to it, from the board's rows. The points to the next place are the server's own, which also know
 * about rows that aren't here. Null when I have no place on this board.
 */
export function raceOf(rows: readonly LeaderboardRow[], over: boolean): Race | null {
  const ranked = rows.filter((row) => row.rank !== null);
  const i = ranked.findIndex((row) => row.is_me);
  if (i < 0) return null;
  const me = ranked[i];
  const above = ranked.slice(0, i).filter((row) => row.points > me.points).at(-1);
  // Many can share my place, and then whoever is above them hasn't been read.
  const next = above && above.points - me.points + 1 === me.points_to_next ? above : null;
  const below = ranked.slice(i + 1).find((row) => row.points < me.points);
  const gap = me.points_to_next ? `${formatPoints(over ? me.points_to_next - 1 : me.points_to_next)} ${over ? "behind" : "more to pass"}` : null;
  return {
    me,
    ahead: gap ? { row: next, words: gap } : null,
    behind: below ? { row: below, words: `${formatPoints(me.points - below.points)} ahead of` } : null,
    level: ranked.find((row) => row !== me && row.points === me.points) ?? null,
    at: next && below ? (me.points - below.points) / (next.points - below.points) : null,
  };
}

/** What it takes to pass the next one, or for whoever is first, how far ahead of the second they are. */
export const raceWords = ({ ahead, behind }: Race, squads: boolean) =>
  ahead ? `${ahead.words} ${ahead.row ? nameOf(ahead.row, squads) : "the next place"}` : behind ? `${behind.words} ${nameOf(behind.row, squads)}` : null;

/** How many rows before and after me belong to where I am. The server sends as many. */
const NEAR = 2;

/**
 * What of a long board shows at first, after the `from` rows that stand somewhere else: its top, and me among the rows around me.
 * "break" stands for rows that are left out, also after the `read` rows from the top, where the server goes on with the ones
 * around me. A single row is never left out.
 */
export function excerpt<R extends { rank: number | null; is_me: boolean }>(rows: readonly R[], { from, count, all, read }: { from: number; count: number; all: boolean; read: number }): (R | "break")[] {
  const me = rows.findIndex((row) => row.is_me);
  const wanted = (i: number) => all || i < from + count || (me >= 0 && Math.abs(i - me) <= NEAR);
  const shows = (i: number) => wanted(i) || (wanted(i - 1) && (wanted(i + 1) || i === rows.length - 1));
  return rows.flatMap((row, i) => {
    if (i < from || !shows(i)) return [];
    const unread = i === read && (row.rank ?? 0) > i + 1;
    return i > from && (unread || !shows(i - 1)) ? ["break" as const, row] : [row];
  });
}
