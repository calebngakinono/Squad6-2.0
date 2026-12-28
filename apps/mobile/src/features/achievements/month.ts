import { andList, awardPlace, monthIdSchema, monthOf, periodById, periodFinalAt, previousPeriod, statOf, type CompetitionPeriod, type EarnedAchievement, type StandingsPlace } from "@squad-six/shared";
import { firstName } from "@/features/goals/view";
import { dayOf } from "@/features/standings/view";
import type { Award } from "./api";
import { factsOf } from "./record";

// A month's awards: who won what in a city or a country. Pure, so it is unit-tested. The server gives them, when a month's results
// become final.

/** An award with the name of whoever won it. */
export type Won = Award & { winner: string | null };

/** A city by its id or a country by its code, as awards name it: "city:5419384", "country:US". */
export type Area = `city:${string}` | `country:${string}`;

export const areaOf = ({ scope, city_id, country_code }: Pick<EarnedAchievement, "scope" | "city_id" | "country_code">): Area | null =>
  scope === "city" && city_id !== null ? `city:${city_id}` : scope === "country" && country_code ? `country:${country_code}` : null;

/** The place a link names. */
export const readArea = (text: string | undefined): Area | null => (/^(city:\d{1,12}|country:[A-Z]{2})$/.test(text ?? "") ? (text as Area) : null);

/** My city and my country, and before them the place that a link names if it is another one. */
export function placesOf(mine: StandingsPlace | null, given: Area | null, all: readonly Won[]): { value: Area; label: string }[] {
  const places: { value: Area; label: string }[] = mine
    ? [
        { value: `city:${mine.city_id}`, label: mine.city },
        { value: `country:${mine.country_code}`, label: mine.country },
      ]
    : [];
  if (!given || places.some(({ value }) => value === given)) return places;
  const there = all.find(({ award }) => areaOf(award) === given);
  return [{ value: given, label: (there && awardPlace(there.award)) ?? "This place" }, ...places];
}

/** The last month whose results are final, which is the one to show before anything has been read. */
export function decidedMonth(today: string, now = new Date()): string {
  const last = previousPeriod(monthOf(today));
  return (now >= periodFinalAt(last) ? last : previousPeriod(last)).id;
}

/** How far back a page reads: a year, or to the month a link names. */
export function readSince(today: string, asked?: string): string {
  const yearAgo = `${Number(today.slice(0, 4)) - 1}${today.slice(4, 7)}`;
  return asked && monthIdSchema.safeParse(asked).success && asked < yearAgo ? asked : yearAgo;
}

/** The months with awards in a place, the last one first. `also`: the one a link names and the one under way, which have none. */
export function monthsOf(all: readonly Won[], area: Area | null, ...also: (string | null | undefined)[]): string[] {
  const months = new Set(all.flatMap(({ award }) => (area && areaOf(award) === area && award.period_id ? [award.period_id] : [])));
  for (const id of also) if (id && monthIdSchema.safeParse(id).success) months.add(id);
  return [...months].sort().reverse();
}

/** The two awards everybody looks at first. */
const MAIN = ["squad_of_the_month", "athlete_of_the_month"];
/** So many have room next to each other. */
const FRONT = 3;

/** Whoever won one of the two main awards, and the others in their order. A shared award is there once for everybody who won it. */
export function winnersOf(all: readonly Won[], area: Area | null, month: string): { standing: Won[]; rest: Won[] } {
  const here = all
    .filter(({ award }) => area !== null && areaOf(award) === area && award.period_id === month)
    .sort((a, b) => a.def.sort - b.def.sort || b.def.subject.localeCompare(a.def.subject) || (a.winner ?? "").localeCompare(b.winner ?? ""));
  const standing = here.filter(({ def }) => MAIN.includes(def.key));
  while (standing.length > FRONT) {
    // Both awards stay in front: the one that is shared by more gives up a place.
    const shared = standing.map(({ def }) => standing.filter((other) => other.def.key === def.key).length);
    standing.splice(shared.lastIndexOf(Math.max(...shared)), 1);
  }
  return { standing, rest: here.filter((won) => !standing.includes(won)) };
}

/** What it was won with: "3,615 points", "19 training days", "Up 1,240 points from October". */
export function wonWith(award: EarnedAchievement): string | null {
  const rise = statOf(award.stats, "improvement");
  if (rise !== null && award.period_id) return `Up ${rise.toLocaleString("en-US")} ${rise === 1 ? "point" : "points"} from ${monthName(previousPeriod(periodById(award.period_id)).id)}`;
  const [first] = factsOf(award, false);
  return first ? `${first.value} ${first.label}` : null;
}

/** "October" */
export const monthName = (id: string) => periodById(id).name.split(" ")[0];

export type EarlierMonth = { id: string; /** "October 2026" */ name: string; standing: Won[] };

/** The months before, each with whoever stood in front. */
export const earlierOf = (all: readonly Won[], area: Area | null, month: string): EarlierMonth[] =>
  monthsOf(all, area)
    .filter((id) => id < month)
    .map((id) => ({ id, name: periodById(id).name, standing: winnersOf(all, area, id).standing }));

export type FullMonth = { /** The award it opens: mine if I have it. */ opens: Won; who: string; line: string };

/** What isn't won against anybody: the months in which every week counted, for athletes and for a squad as a whole. */
export function fullMonthOf(all: readonly Won[], month: string, me: string): FullMonth[] {
  const here = all.filter(({ award }) => award.period_id === month).sort((a, b) => a.def.sort - b.def.sort || Number(b.owner.id === me) - Number(a.owner.id === me));
  return [...new Set(here.map(({ def }) => def.key))].map((key) => {
    const these = here.filter(({ def }) => def.key === key);
    const [first] = these;
    const members = statOf(first.award.stats, "members");
    const least = statOf(first.def.criteria, "workouts_per_week");
    return {
      opens: first,
      who: first.def.subject === "squad" ? first.winner || "Your squad" : andList(these.map(({ owner, winner }) => (owner.id === me ? "You" : firstName(winner)))),
      line: first.def.subject === "squad" ? `${members ? `All ${members} members` : "Every member"}, every week` : `${least ? `${least} workouts or more` : "Workouts"}, every week`,
    };
  });
}

/** When the next awards are given. Null where the server doesn't say that there are any. */
export const nextAwards = (month: CompetitionPeriod | null): { title: string; value: string } | null =>
  month?.titles ? { title: `${monthName(month.id)}’s awards`, value: dayOf(month.final_at, "long") } : null;

/** What there is to say without any awards. `month`: the one a link names. `next`: the month that is decided next. */
export function openWords(next: CompetitionPeriod | null, { month, home }: { month: string | null; /** Whether there is a place to look in. */ home: boolean }): { title: string; line: string } {
  if (!home) return { title: "Where is home?", line: "Every month has awards for your city and your country." };
  if (month && month !== next?.id) return { title: `Nothing for ${monthName(month)}`, line: "No award was given here, or its winner keeps it private." };
  if (!next || next.titles === undefined) return { title: "Still to be won", line: "A month’s awards are given as soon as its results are final." };
  const name = monthName(next.id);
  if (!next.titles) return { title: "No awards yet", line: next.ranked ? `${name} has no awards.` : `${name} is for practice and has no awards.` };
  return { title: next.status === "closing" ? "Soon decided" : "Still to be won", line: `${name}’s awards are given on ${dayOf(next.final_at, "long")}.` };
}
