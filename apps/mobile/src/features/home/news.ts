import { andList, awardPeriod, periodById, statOf, type CompetitionPeriod } from "@squad-six/shared";
import type { Award, CabinetOwner } from "@/features/achievements/api";
import { monthName } from "@/features/achievements/month";
import { endOf, type Recap } from "@/features/recaps/view";
import { formatPoints } from "@/features/standings/view";

// The one thing Home announces: a title, what else came into my cabinet or my squad's while I was away, a season of mine that is
// over, or else a season or a month that has been decided. Pure, so it is unit-tested.

export type News =
  | { kind: "title"; award: Award }
  | { kind: "awards"; owner: CabinetOwner; /** The latest first. */ awards: Award[] }
  | { kind: "season"; recap: Recap }
  | { kind: "decided"; period: CompetitionPeriod };

type Input = {
  awards: readonly Award[];
  /** My last season, when it has just ended. */
  recap: Recap | null;
  periods: readonly CompetitionPeriod[];
  /** Whether it came in the last two weeks and nobody has opened it here. */
  isNew: (what: { id: string; earned_at: string }) => boolean;
};

/** Gold before silver and bronze, and the country before the city: the list of achievements ends with the national ones. */
const better = (a: Award, b: Award) => (statOf(a.def.criteria, "place_rank") ?? 0) - (statOf(b.def.criteria, "place_rank") ?? 0) || b.def.sort - a.def.sort;

export function newsOf({ awards, recap, periods, isNew }: Input): News | null {
  // Mine first.
  const waiting = awards
    .filter(({ award }) => isNew(award))
    .sort((a, b) => a.owner.kind.localeCompare(b.owner.kind) || b.award.earned_at.localeCompare(a.award.earned_at) || better(a, b));
  const title = waiting.find(({ def }) => def.kind === "championship");
  if (title) return { kind: "title", award: title };
  if (waiting.length > 0) return { kind: "awards", owner: waiting[0].owner, awards: waiting.filter(({ owner }) => owner.id === waiting[0].owner.id) };
  if (recap && recap.workouts > 0 && isNew(endOf(periodById(recap.period_id)))) return { kind: "season", recap };
  const decided = periods.filter(({ id, status, titles, final_at }) => status === "final" && titles && isNew({ id, earned_at: final_at }));
  const period = decided.find(({ kind }) => kind === "season") ?? decided[0];
  return period ? { kind: "decided", period } : null;
}

export function newsWords(news: News, squad: string | null): { title: string; line: string } {
  if (news.kind === "decided") {
    const { id, kind } = news.period;
    return kind === "season" ? { title: `${periodById(id).name} is decided`, line: "See the champions" } : { title: `${monthName(id)}’s awards are out`, line: "See who won them" };
  }
  if (news.kind === "season") {
    const { period_id, workouts, by_week } = news.recap;
    const weeks = by_week.filter((k) => k > 0).length;
    return { title: `Your ${periodById(period_id).name}`, line: `${formatPoints(workouts)} ${workouts === 1 ? "workout" : "workouts"}${weeks > 1 ? ` in ${weeks} weeks` : ""}` };
  }
  const ours = squad ?? "your squad";
  if (news.kind === "title") {
    const { award, def, owner } = news.award;
    // "Fall 2026" stays together when the line breaks.
    return { title: def.name, line: [owner.kind === "squad" && ours, awardPeriod(award)?.replace(" ", "\u00a0")].filter(Boolean).join(", ") };
  }
  const names = news.awards.map(({ def }) => def.name);
  const theirs = news.owner.kind === "squad";
  if (names.length === 1) return { title: names[0], line: theirs ? `New for ${ours}` : "New in your trophy cabinet" };
  return { title: `${names.length} new ${theirs ? `for ${ours}` : "achievements"}`, line: andList(names.length > 3 ? [...names.slice(0, 2), `${names.length - 2} more`] : names) };
}
