import {
  addDays,
  daysBetween,
  joinParts,
  monthOf,
  nextPeriod,
  periodById,
  previousPeriod,
  SEASON_LINES,
  SEASON_NUMBERS,
  seasonOf,
  spoken,
  weekStart,
  type AthleteRecap,
  type Period,
  type SocialSeasonCard,
  type SquadRecap,
} from "@squad-six/shared";
import type { Fact } from "@/components/facts";
import { activityLabel } from "@/features/history/view";
import { areaOf, formatPoints } from "@/features/standings/view";
import { heightsOf } from "./range";

// What a season's recap says, and how its weeks lie on the calendar. Pure, so it is unit-tested. The server added everything up.

export type Recap = (AthleteRecap & { kind: "athlete" }) | (SquadRecap & { kind: "squad" });

// Which seasons there are

/** A season is looked back on for so many days after its last. Then the page opens with the one that is on. */
const LOOK_BACK = 28;

/** The seasons since somebody is here, the latest first. */
export function seasonsSince(since: string, today: string): Period[] {
  const seasons = [seasonOf(today)];
  while (seasons.at(-1)!.startsOn > since) seasons.push(previousPeriod(seasons.at(-1)!));
  return seasons;
}

/** The season to begin with. `since`: when somebody signed up, or null where that isn't known yet. */
export function openingOf(today: string, since: string | null): string {
  const running = seasonOf(today), last = previousPeriod(running);
  return daysBetween(last.endsOn, today) <= LOOK_BACK && (since === null || since <= last.endsOn) ? last.id : running.id;
}

/** A season on the calendar: how many weeks (Monday to Sunday) it touches, and where in them each of its months begins, from 0 to 1. */
export type Calendar = { weeks: number; months: { name: string; at: number }[] };

export function calendarOf(season: Period): Calendar {
  const monday = weekStart(season.startsOn);
  const weeks = Math.floor(daysBetween(monday, season.endsOn) / 7) + 1;
  const first = monthOf(season.startsOn), second = nextPeriod(first);
  return {
    weeks,
    months: [first, second, nextPeriod(second)].map(({ name, startsOn }) => ({ name: name.slice(0, 3), at: daysBetween(monday, startsOn) / (7 * weeks) })),
  };
}

// Its numbers

type Counted = (typeof SEASON_NUMBERS)[number];
const count = (n: number, one: string, many = `${one}s`): Fact => ({ value: formatPoints(n), label: n === 1 ? one : many });
const best = (r: Recap) => Math.max(0, ...r.by_week);

const numbers: Record<Counted, { chip: string; of: (r: Recap) => number | undefined; say: (n: number) => Fact }> = {
  workouts: { chip: "Workouts", of: (r) => r.workouts, say: (n) => count(n, "workout") },
  points: { chip: "Points", of: (r) => r.points, say: (n) => count(n, "point") },
  // Hours say enough about a season. Before there are ten it is counted in minutes.
  minutes: { chip: "Time", of: (r) => r.active_minutes, say: (n) => (n < 600 ? count(n, "minute trained", "minutes trained") : count(Math.floor(n / 60), "hour trained", "hours trained")) },
  days: { chip: "Training days", of: (r) => (r.kind === "athlete" ? r.active_days : undefined), say: (n) => count(n, "training day") },
  athletes: { chip: "Athletes", of: (r) => (r.kind === "squad" ? r.active_members : undefined), say: (n) => count(n, "athlete trained", "athletes trained") },
  best: { chip: "Best week", of: (r) => best(r) || undefined, say: (n) => ({ value: formatPoints(n), label: "in the best week" }) },
};

/** The three every season has. */
export const mainNumbers = (r: Recap): Fact[] => [numbers.workouts.say(r.workouts), numbers.points.say(r.points), numbers.minutes.say(r.active_minutes)];

const DAY = { month: "long", day: "numeric", timeZone: "UTC" } as const;
/** "November 16 to 22", "October 26 to November 1", or the one day a week has in its season. The last word doesn't stand alone. */
function daysOf(from: string, to: string): string {
  const [a, b] = [from, to].map((day) => new Date(`${day}T00:00:00Z`).toLocaleDateString("en-US", DAY));
  if (from === to) return a;
  return `${a} to\u00a0${from.slice(0, 7) === to.slice(0, 7) ? Number(to.slice(8)) : b.replace(" ", "\u00a0")}`;
}

/** What else there is to tell, a line for each. */
export function detailsOf(r: Recap): { title: string; value: string; when?: string }[] {
  const season = periodById(r.period_id);
  const monday = addDays(weekStart(season.startsOn), 7 * r.by_week.lastIndexOf(best(r))), sunday = addDays(monday, 6);
  const from = monday < season.startsOn ? season.startsOn : monday, to = sunday > season.endsOn ? season.endsOn : sunday;
  const { value, label } = count(best(r), "workout");
  return [
    ...(best(r) > 0
      ? [
          { title: "Best week", value: `${value} ${label}`, when: daysOf(from, to) },
          { title: "Weeks with a workout", value: `${r.by_week.filter((k) => k > 0).length} of ${r.by_week.length}` },
        ]
      : []),
    ...(r.kind === "squad"
      ? [{ title: "Athletes who trained", value: formatPoints(r.active_members) }]
      : [{ title: "Training days", value: formatPoints(r.active_days) }, ...(r.top_activity ? [{ title: "Trained most", value: activityLabel(r.top_activity, r.top_activity_name) }] : [])]),
  ];
}

/** Where somebody was ranked in it: in their city and their country. Without a city or points they aren't. */
export function placesOf(r: Recap): { scope: "city" | "country"; name: string; rank: number; of: number }[] {
  return [
    { scope: "city" as const, name: r.city, rank: r.city_rank, of: r.city_ranked },
    { scope: "country" as const, name: r.country, rank: r.country_rank, of: r.country_ranked },
  ].flatMap(({ scope, name, rank, of }) => (name && rank !== null && of !== null ? [{ scope, name, rank, of }] : []));
}

// What others see of it: a picture that goes out, or a post

/** What somebody can put on it. */
export type Choice = Counted | "titles" | (typeof SEASON_LINES)[number];
const EVERYTHING: readonly Choice[] = [...SEASON_NUMBERS, "titles", ...SEASON_LINES];
/** So many numbers fit beside each other. */
const FIT = 3;

type Titles = NonNullable<SocialSeasonCard["titles"]>;
export type Titled = { recap: Recap; /** What was won in it and has been opened, the best first. */ titles: Titles; /** Whether its places count. Nobody is ranked in a season of practice. */ ranked: boolean };

/** It with only what was chosen. The server writes the card of a post the same way (share_season_to_social). */
export function cardOf({ recap, titles, ranked }: Titled, chosen: readonly Choice[]): SocialSeasonCard {
  const parts: Partial<Record<Choice, unknown>> = {
    ...Object.fromEntries(SEASON_NUMBERS.map((key) => [key, numbers[key].of(recap)])),
    titles: titles.length > 0 ? titles : undefined,
    ...Object.fromEntries((ranked ? placesOf(recap) : []).map(({ scope, name, rank, of }) => [scope, { name, rank, of }])),
    activity: recap.kind === "athlete" && recap.top_activity ? { key: recap.top_activity, name: recap.top_activity_name ?? undefined } : undefined,
  };
  return {
    season: recap.period_id,
    ...(recap.status === "running" ? { running: true } : {}),
    heights: heightsOf(recap.by_week),
    ...(recap.kind === "squad" ? { squad: { id: recap.squad_id, name: recap.squad_name } } : {}),
    ...Object.fromEntries(chosen.map((key) => [key, parts[key]]).filter(([, part]) => part !== undefined)),
  };
}

const placeLine = (value: "city" | "country", { name, rank, of }: NonNullable<SocialSeasonCard["city"]>) => `#${formatPoints(rank)} of ${formatPoints(of)} in ${areaOf({ value, label: name })}`;

const linesOf = ({ city, country, activity }: SocialSeasonCard): [Choice, string][] => [
  ...(city ? [["city", placeLine("city", city)] as [Choice, string]] : []),
  ...(country ? [["country", placeLine("country", country)] as [Choice, string]] : []),
  ...(activity ? [["activity", `Mostly ${activityLabel(activity.key, activity.name)}`] as [Choice, string]] : []),
];

/** Everything there is to choose from: the numbers, the awards, and the lines in their own words. The short one goes first, so the places take fewer rows. */
export function choicesOf(titled: Titled): { key: Choice; chip: string }[] {
  const all = cardOf(titled, EVERYTHING);
  return [
    ...SEASON_NUMBERS.filter((key) => all[key] !== undefined).map((key) => ({ key, chip: numbers[key].chip })),
    ...(all.titles ? [{ key: "titles" as const, chip: all.titles.length > 1 ? "Awards" : all.titles[0].name }] : []),
    ...linesOf(all)
      .sort(([a], [b]) => Number(b === "activity") - Number(a === "activity"))
      .map(([key, chip]) => ({ key, chip })),
  ];
}

/** Until somebody chooses. A place says which city it is in, so it waits to be asked for. */
export const FIRST_CHOICE: readonly Choice[] = ["minutes", "points", "workouts", "titles"];

const isNumber = (choice: Choice): choice is Counted => choice in numbers;

/** With one more or one less. A fourth number takes the place of the one that was chosen first. */
export function chosenWith(chosen: readonly Choice[], choice: Choice): Choice[] {
  if (chosen.includes(choice)) return chosen.filter((c) => c !== choice);
  const first = isNumber(choice) && chosen.filter(isNumber).length === FIT ? chosen.find(isNumber) : null;
  return [...chosen.filter((c) => c !== first), choice];
}

/** So many more titles have room under the first one. The others are counted. */
const NAMED = 2;

/** Whose it is, where nothing else says so, and that it is still on: "Maya", "Early Birds, so far", "So far". */
export function whoseOf({ squad, running }: SocialSeasonCard, name?: string | null): string {
  const who = squad?.name ?? name;
  return who ? joinParts(who, running && "so far") : running ? "So far" : "";
}

/** What it says: the best title, what else was won in a line of its own, the numbers, and the lines at its foot. */
export function wordsOf(card: SocialSeasonCard): { title: string | null; more: string | null; facts: Fact[]; lines: string[] } {
  const [title = null, ...others] = (card.titles ?? []).map(({ name }) => name);
  const named = others.length > NAMED + 1 ? NAMED : others.length;
  return {
    title,
    more: joinParts(...others.slice(0, named), others.length > named && `${others.length - named} more`) || null,
    facts: SEASON_NUMBERS.flatMap((key) => (card[key] === undefined ? [] : numbers[key].say(card[key]))),
    lines: linesOf(card).map(([, line]) => line),
  };
}

/** The same for a screen reader. */
export function spokenOf(card: SocialSeasonCard, name?: string | null): string {
  const { title, more, facts, lines } = wordsOf(card);
  return [periodById(card.season).name, spoken(whoseOf(card, name)), title, more && spoken(more), ...facts.map((f) => `${f.value} ${f.label}`), ...lines].filter(Boolean).join(", ");
}

// When it is over

/** A season that has ended waits to be looked back on, like an award that waits to be opened (features/achievements/opened.ts). */
export const endOf = ({ id, endsOn }: Period) => ({ id: `recap:${id}`, earned_at: `${addDays(endsOn, 1)}T00:00:00Z` });
