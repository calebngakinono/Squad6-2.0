import { groupHallOfFame, periodById, type CompetitionPeriod, type HallOfFameRow, type LeaderboardRow } from "@squad-six/shared";
import { dayOf, formatPoints, statusOf, type Board, type Entry } from "./view";

// The Hall of Fame: who won a season in my city or my country. Pure, so it is unit-tested. Titles and places are the server's.

export type HallSeason = { id: string; /** "Fall 2026" */ name: string; /** Its first three places, in their order. */ podium: Entry[] };

/** The seasons with titles on one board, the latest first. `mine`: my own id and my squad's. */
export const seasonsOf = (rows: readonly HallOfFameRow[], board: Board, mine: readonly (string | undefined)[]): HallSeason[] =>
  groupHallOfFame(rows)
    .map((season) => ({
      id: season.periodId,
      name: season.name,
      podium: (board === "squads" ? season.squads : season.athletes).map(({ subject_id, name, avatar_path, points, place_rank }) => ({
        subject_id,
        name,
        avatar_path,
        points,
        rank: place_rank,
        is_me: mine.includes(subject_id),
        city: null,
        previous_rank: null,
      })),
    }))
    .filter(({ podium }) => podium.length > 0);

/**
 * Whether a season's final board has these champions at its top. The server shows me the one of the city I, or my squad, had then.
 * That can be another one, and it says nothing here.
 */
export const isBoardOf = ({ podium }: HallSeason, board: readonly LeaderboardRow[]) =>
  podium.some((p) => board.some((row) => row.subject_id === p.subject_id && row.rank === p.rank));

/** A season's podium, with my own place on its final board. */
export function linesOf(season: HallSeason, board: readonly LeaderboardRow[] = []): Entry[] {
  const { podium } = season;
  const me = board.find((row) => row.is_me && row.rank !== null);
  if (!me || !isBoardOf(season, board) || podium.some((p) => p.subject_id === me.subject_id)) return podium;
  // I can be ahead of them: a champion who hides their achievements isn't in the Hall of Fame.
  return [...podium, me].sort((a, b) => a.rank! - b.rank!);
}

const NTH = ["second", "third", "fourth", "fifth", "sixth", "seventh", "eighth", "ninth"];

/** What a champion of the latest season won, and from the second time on how many titles that makes on this board. */
export function titleWords(seasons: readonly HallSeason[], champion: Entry, squads: boolean): string {
  const titles = seasons.filter(({ podium }) => podium.some((row) => row.rank === 1 && row.subject_id === champion.subject_id)).length;
  const count = titles > 1 ? `, ${champion.is_me ? "your" : "their"} ${NTH[titles - 2] ?? `${titles}th`} title` : "";
  return `${squads ? "Champions" : "Champion"} of ${seasons[0].name}${count}`;
}

export const pointsOf = (points: number) => `${formatPoints(points)} ${points === 1 ? "point" : "points"}`;

const nameOf = ({ id }: CompetitionPeriod) => periodById(id).name;

/** Which season or month is decided next: one that is over and still being checked, or the one under way. */
export function comingOf(periods: readonly CompetitionPeriod[], kind: CompetitionPeriod["kind"]): CompetitionPeriod | null {
  const these = periods.filter((period) => period.kind === kind);
  return these.find(({ status }) => status === "closing") ?? these.find(({ status }) => status === "active") ?? null;
}

/** That season in one line. "Next title" only where the server says that there is one. */
export function comingWords(season: CompetitionPeriod): { title: string; value: string | null } {
  if (season.status === "closing" && season.titles) return { title: nameOf(season), value: `Champions on ${dayOf(season.final_at)}` };
  return { title: season.status === "active" && season.ranked && season.titles ? "Next title" : nameOf(season), value: statusOf(season) };
}

/** What stands under the cup as long as nobody here has won it. Without a city (no `area`) there is no telling whether somebody has. */
export function openWords(season: CompetitionPeriod | null, { squads, area }: { squads: boolean; area: string | null }): { title: string; line: string } {
  if (area === null) return { title: "Where is home?", line: "The Hall of Fame has the champions of your city and your country." };
  if (!season || season.titles === undefined) return { title: "Still to be won", line: "The champions of a season are added here as soon as its results are final." };
  if (!season.titles) return { title: "Still to be won", line: `${nameOf(season)} ${season.ranked ? "has" : "is for practice and has"} no titles. The cup for ${area} waits for the first season that does.` };
  if (season.status === "closing") return { title: "Soon decided", line: `${nameOf(season)} is over. The champions of ${area} are named on ${dayOf(season.final_at, "long")}.` };
  return { title: "Still to be won", line: `The cup for ${area} goes to the ${squads ? "squad" : "athlete"} with the most points when ${nameOf(season)} ends on ${dayOf(season.ends_on, "long")}.` };
}
