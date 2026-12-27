import { addDays, daysBetween, joinParts, monthOf, nextPeriod, periodById, previousPeriod, seasonOf, weekStart, type AthleteRecap, type Period, type SquadRecap } from "@squad-six/shared";
import type { Fact } from "@/components/facts";
import { activityLabel } from "@/features/history/view";
import { areaOf, formatPoints } from "@/features/standings/view";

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

const count = (n: number, one: string, many = `${one}s`): Fact => ({ value: formatPoints(n), label: n === 1 ? one : many });
/** Hours say enough about a season. Before there are ten it is counted in minutes. */
const trained = (minutes: number): Fact => (minutes < 600 ? count(minutes, "minute trained", "minutes trained") : count(Math.floor(minutes / 60), "hour trained", "hours trained"));
const best = (r: Recap) => Math.max(0, ...r.by_week);

const numbers = {
  workouts: { chip: "Workouts", of: (r: Recap) => count(r.workouts, "workout") },
  points: { chip: "Points", of: (r: Recap) => count(r.points, "point") },
  time: { chip: "Time", of: (r: Recap) => trained(r.active_minutes) },
  days: { chip: "Training days", of: (r: Recap) => (r.kind === "athlete" ? count(r.active_days, "training day") : null) },
  athletes: { chip: "Athletes", of: (r: Recap) => (r.kind === "squad" ? count(r.active_members, "athlete trained", "athletes trained") : null) },
  best: { chip: "Best week", of: (r: Recap): Fact | null => (best(r) > 0 ? { value: formatPoints(best(r)), label: "in the best week" } : null) },
} as const;
type Counted = keyof typeof numbers;

/** The three every season has. */
export const mainNumbers = (r: Recap): Fact[] => (["workouts", "points", "time"] as const).map((key) => numbers[key].of(r));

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

// What goes on its picture

/** What somebody can put there: numbers, the titles, and lines. */
export type Choice = Counted | "titles" | "city" | "country" | "activity";
/** So many numbers fit beside each other. */
const FIT = 3;

export type Titled = { recap: Recap; titles: readonly string[]; /** Whether its places count. Nobody is ranked in a season of practice. */ ranked: boolean };

const lines = ({ recap, ranked }: Titled): Partial<Record<Choice, string>> => ({
  ...(ranked ? Object.fromEntries(placesOf(recap).map(({ scope, name, rank, of }) => [scope, `#${formatPoints(rank)} of ${formatPoints(of)} in ${areaOf({ value: scope, label: name })}`])) : {}),
  ...(recap.kind === "athlete" && recap.top_activity ? { activity: `Mostly ${activityLabel(recap.top_activity, recap.top_activity_name)}` } : {}),
});

/** Everything there is to choose from, in the order of the picture. A line stands there in its own words. */
export function choicesOf(titled: Titled): { key: Choice; chip: string }[] {
  const { recap, titles } = titled;
  return [
    ...(Object.keys(numbers) as Counted[]).filter((key) => numbers[key].of(recap)).map((key) => ({ key, chip: numbers[key].chip })),
    ...(titles.length > 0 ? [{ key: "titles" as const, chip: titles.length > 1 ? "Awards" : titles[0] }] : []),
    ...(Object.entries(lines(titled)) as [Choice, string][]).map(([key, chip]) => ({ key, chip })),
  ];
}

/** Until somebody chooses. A place says which city it is in, so it waits to be asked for. */
export const FIRST_CHOICE: readonly Choice[] = ["time", "points", "workouts", "titles"];

const isNumber = (choice: Choice): choice is Counted => choice in numbers;

/** With one more or one less. A fourth number takes the place of the one that was chosen first. */
export function chosenWith(chosen: readonly Choice[], choice: Choice): Choice[] {
  if (chosen.includes(choice)) return chosen.filter((c) => c !== choice);
  const first = isNumber(choice) && chosen.filter(isNumber).length === FIT ? chosen.find(isNumber) : null;
  return [...chosen.filter((c) => c !== first), choice];
}

/** So many more titles have room under the first one. The others are counted. */
const NAMED = 2;

/** What the picture says: the best title, what else was won in a line of its own, up to three numbers, and the lines at its foot. */
export function pictured(titled: Titled, chosen: readonly Choice[]): { title: string | null; more: string | null; facts: Fact[]; lines: string[] } {
  const on = choicesOf(titled).filter(({ key }) => chosen.includes(key));
  const [title = null, ...others] = chosen.includes("titles") ? titled.titles : [];
  const uncounted = others.length > NAMED + 1 ? NAMED : others.length;
  return {
    title,
    more: joinParts(...others.slice(0, uncounted), others.length > uncounted && `${others.length - uncounted} more`) || null,
    facts: on.flatMap(({ key }) => (isNumber(key) ? (numbers[key].of(titled.recap) ?? []) : [])),
    lines: on.flatMap(({ key }) => lines(titled)[key] ?? []),
  };
}
