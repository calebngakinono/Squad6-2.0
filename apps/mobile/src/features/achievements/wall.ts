import { nextAchievement, periodById, statOf, type AchievementDefinition, type AchievementKind, type AchievementProgress, type EarnedAchievement, type Period, type Toward } from "@squad-six/shared";
import { deviceToday } from "@/lib/today";
import { cupOf } from "@/theme/prints";
import { soFar } from "./record";
import { underPrint, type Cabinet } from "./shelf";

// What hangs on the wall of a trophy cabinet: one place for everything that can be earned, and the cups in front. Pure, so it is
// unit-tested.

export type Place = {
  def: AchievementDefinition;
  /** Every time it was earned, the last one first. None yet: a first proof hangs there. */
  awards: EarnedAchievement[];
  /** How far I am, on the next one of its row. */
  toward: Toward | null;
};
export type Section = { title: string; places: Place[] };

/** What can still be earned. Only my own wall shows that, and my squad's. */
export type Open = {
  progress: AchievementProgress | null;
  /** This month ("2026-12"), if it gives awards. A month of practice gives none, and the wall promises none. */
  month: string | null;
};

const ROWS: readonly { title: string; kind: AchievementKind }[] = [
  { title: "Workouts", kind: "milestone" },
  { title: "Weeks in a row", kind: "consistency" },
  { title: "Special", kind: "special" },
];

const latestFirst = (a: EarnedAchievement, b: EarnedAchievement) => b.earned_at.localeCompare(a.earned_at);

/** Whether somebody who doesn't have it yet still can. */
function canEarn({ kind, criteria }: AchievementDefinition, { defs, earned }: Cabinet, { month }: Open): boolean {
  if (kind === "milestone" || kind === "consistency") return true;
  // The first thousand athletes have the special one. Whether there is room left, nobody here knows.
  if (kind !== "monthly_award" || !month) return false;
  if (criteria.measure !== "rookie_points") return true;
  const first = earned.find((e) => statOf(defs.get(e.definition_key)?.criteria ?? {}, "accepted_workouts") === 1);
  return !first || deviceToday(new Date(first.earned_at)) >= periodById(month).startsOn;
}

/** The wall, row by row. `open` is null on somebody else's: it has only what they earned. */
export function wallOf(cabinet: Cabinet, subject: AchievementDefinition["subject"], open: Open | null): Section[] {
  const has = new Set(cabinet.earned.map((e) => e.definition_key));
  const section = (title: string, kind: AchievementKind): Section => {
    const row = [...cabinet.defs.values()].filter((d) => d.kind === kind && d.subject === subject);
    const next = open?.progress ? nextAchievement(row, has, open.progress) : null;
    return {
      title,
      places: row
        .filter((def) => has.has(def.key) || (open !== null && canEarn(def, cabinet, open)))
        .map((def) => ({ def, awards: cabinet.earned.filter((e) => e.definition_key === def.key).sort(latestFirst), toward: next?.def === def ? next.toward : null })),
    };
  };
  const monthly = section("Monthly awards", "monthly_award");
  const rows = ROWS.map(({ title, kind }) => section(title, kind));
  // What a month was won with comes first. As a row of empty places it comes last.
  const won = monthly.places.some(({ awards }) => awards.length > 0);
  return (won ? [monthly, ...rows] : [...rows, monthly]).filter(({ places }) => places.length > 0);
}

export type Cup = { award: EarnedAchievement; def: AchievementDefinition; cup: NonNullable<ReturnType<typeof cupOf>> };

/** The cups, season by season: the last one first, and in it the best place first, a country's before a city's. */
export function cupsOf({ defs, earned }: Cabinet): { season: string; cups: Cup[] }[] {
  const seasons = new Map<string, Cup[]>();
  for (const award of earned) {
    const def = defs.get(award.definition_key);
    const cup = def && cupOf(def.artwork);
    if (!cup || !award.period_id) continue;
    seasons.set(award.period_id, [...(seasons.get(award.period_id) ?? []), { award, def, cup }]);
  }
  const wide = ({ award }: Cup) => Number(award.scope === "country");
  return [...seasons]
    .map(([season, cups]) => ({ season, cups: cups.sort((a, b) => a.cup.metal - b.cup.metal || wide(b) - wide(a)) }))
    .sort((a, b) => periodById(b.season).startsOn.localeCompare(periodById(a.season).startsOn));
}

/** Everything that was earned in a season: its cups with the best first, the awards of its months, and what was reached in it. */
export function earnedIn(cabinet: Cabinet, { id, startsOn, endsOn }: Period): Place[] {
  const cups = cupsOf(cabinet).find(({ season }) => season === id)?.cups ?? [];
  const within = ({ period_id, earned_at }: EarnedAchievement) => {
    const day = period_id ? periodById(period_id).startsOn : deviceToday(new Date(earned_at));
    return day >= startsOn && day <= endsOn;
  };
  const defs = [...cabinet.defs.values()];
  return [
    ...cups.map(({ def, award }) => ({ def, awards: [award], toward: null })),
    ...(["monthly_award", "special", "milestone", "consistency"] as const)
      .flatMap((kind) => defs.filter((def) => def.kind === kind))
      .map((def) => ({ def, awards: cabinet.earned.filter((e) => e.definition_key === def.key && within(e)).sort(latestFirst), toward: null }))
      .filter(({ awards }) => awards.length > 0),
  ];
}

/** What stands under a print: where or when it was earned, how often, or how far I am. */
export function lineOf({ awards, toward }: Place): string | null {
  if (awards.length > 1) return `${awards.length} times`;
  if (awards.length === 1) return underPrint(awards[0]);
  if (!toward) return null;
  return toward.done > 0 ? `${toward.done.toLocaleString("en-US")} of ${toward.total.toLocaleString("en-US")}` : "Up next";
}

/** The same for a screen reader. */
export function spokenLine(place: Place): string {
  const { awards, toward } = place;
  if (awards.length === 0) return toward ? `Up next, ${soFar(toward)}` : "Not earned yet";
  return `Earned, ${lineOf(place)}`;
}
