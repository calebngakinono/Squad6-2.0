import {
  andList,
  awardPeriod,
  awardPlace,
  joinParts,
  periodById,
  previousPeriod,
  statOf,
  type AchievementDefinition,
  type EarnedAchievement,
  type SocialAchievementCard,
  type Toward,
} from "@squad-six/shared";
import type { Fact } from "@/components/facts";
import type { Award } from "./api";

// The words on an achievement's page, on its picture and in a post. Pure, so they are unit-tested. The numbers are the server's, as they were when it was earned.

const figure = (n: number) => n.toLocaleString("en-US");
const count = (n: number, one: string) => `${figure(n)} ${n === 1 ? one : `${one}s`}`;

/** "December 4, 2026", or for what a month or a season decides "Denver, November 2026". */
export function whenOf(award: Pick<EarnedAchievement, "earned_at" | "period_id" | "stats">): string {
  const period = awardPeriod(award);
  return period ? [awardPlace(award), period].filter(Boolean).join(", ") : new Date(award.earned_at).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
}

/** What a picture or a post says about an award. `name` is its owner's. When it is posted, the server writes the same from its own record. */
export const cardOf = ({ award, def, owner }: Award, name: string): SocialAchievementCard => ({
  achievement: award.id,
  name: def.name,
  artwork: def.artwork,
  earned_at: award.earned_at,
  period_id: award.period_id ?? undefined,
  place: awardPlace(award) ?? undefined,
  number: statOf(award.stats, "number") ?? undefined,
  squad: owner.kind === "squad" ? { id: owner.id, name } : undefined,
});

/** The line under its name there: "Denver, Fall 2026", or for one of the first athletes "No. 12 ∙ October 9, 2026". */
export const lineOf = ({ number, earned_at, period_id, place }: SocialAchievementCard): string =>
  joinParts(number !== undefined && `No. ${figure(number)}`, whenOf({ earned_at, period_id: period_id ?? null, stats: { place } }));

/** What it takes, said to whoever is reading. The server says "your first workout" about the one and "their city" about the other. */
export const describe = ({ description }: AchievementDefinition, mine: boolean) =>
  mine ? description.replaceAll(/\btheir\b/g, "your") : description.replace(/^Your\b/, "Their");

const PLACES = ["First", "Second", "Third"];

/** What stands on a title's plaque: "First of 212 athletes", or its place alone where nobody else was ranked. */
export function plaqueOf({ stats }: EarnedAchievement, { criteria, subject }: AchievementDefinition): string | null {
  const place = PLACES[(statOf(criteria, "place_rank") ?? 0) - 1];
  const field = statOf(stats, "competitors");
  return place ? `${place} ${field && field > 1 ? `of ${count(field, subject)}` : "place"}` : null;
}

/** The numbers behind it, at most three. None where its name says it already. */
export function factsOf({ stats, period_id }: EarnedAchievement, squads: boolean): Fact[] {
  const stat = (key: string) => statOf(stats, key);
  const facts: Fact[] = [];
  const add = (key: string, label: string | ((n: number) => string), value = figure) => {
    const n = stat(key);
    if (n !== null) facts.push({ value: value(n), label: typeof label === "string" ? label : label(n) });
  };
  const limit = stat("limit");
  if (limit !== null) add("number", `of the first ${figure(limit)}`);
  if (period_id && stat("improvement") !== null) add("improvement", `more than in ${monthBefore(period_id)}`, (n) => `+${figure(n)}`);
  add("active_days", (n) => (n === 1 ? "training day" : "training days"));
  add("workouts", (n) => (n === 1 ? "workout" : "workouts"));
  add("points", (n) => (n === 1 ? "point" : "points"));
  // Said with the weeks of a month nobody missed. On its own a squad's size is no result.
  if (stat("weeks") !== null) add("members", "members");
  if (period_id) add("weeks", (n) => (n === 1 ? "full week" : "full weeks"));
  add("competitors", squads ? "squads ranked" : "athletes ranked");
  return facts.slice(0, 3);
}

const monthBefore = (id: string) => previousPeriod(periodById(id)).name.split(" ")[0];

/** An exact tie, on the same points on the same days. */
export function tieOf({ stats }: EarnedAchievement, squads: boolean): string | null {
  const others = (statOf(stats, "co_winners") ?? 1) - 1;
  return others > 0 ? `Shared with ${count(others, squads ? "other squad" : "other athlete")}, on the same points.` : null;
}

/** Every other time the same was earned, the last one first. */
export const otherTimes = (earned: readonly EarnedAchievement[], { id, definition_key }: EarnedAchievement): EarnedAchievement[] =>
  earned.filter((e) => e.definition_key === definition_key && e.id !== id).sort((a, b) => b.earned_at.localeCompare(a.earned_at));

/** How far I am, and what is left: "34 so far, 16 to go". */
export function soFar({ done, total, unit }: Toward): string {
  const togo = done > 0 ? `${figure(total - done)} to go` : `${count(total, unit === "weeks" ? "week" : "workout")} to go`;
  return done > 0 ? `${unit === "weeks" ? count(done, "week") : figure(done)} so far, ${togo}` : togo;
}

/** Who in my squad has it: "You and Jules". More than four are counted. */
export function holders(names: readonly string[], { too }: { too: boolean }): string | null {
  if (names.length === 0) return null;
  const said = names.length > 4 ? [...names.slice(0, 3), `${names.length - 3} others`] : names;
  return `${andList(said)} ${names.length > 1 || names[0] === "You" ? "have" : "has"} it${too ? " too" : ""}`;
}
