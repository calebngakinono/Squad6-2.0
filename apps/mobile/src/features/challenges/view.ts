import { andList, type ChallengeTier, type ChallengeWeek, type DistanceGoal, type MyChallenge } from "@squad-six/shared";
import { until } from "@/features/workout/result-format";
import { causeMessage } from "@/lib/errors";

// What this week's challenges say. Pure, so it is unit-tested. Nothing here decides a level or a point: those come from the
// server (my_challenges). These only turn its numbers into words, and into how far the light has come down a mountain.

export type TieredChallenge = Extract<MyChallenge, { kind: "individual_tiered" }>;
export type SquadChallenge = Extract<MyChallenge, { kind: "squad_participation" }>;

export const tierLabel = (tier: string) => tier.charAt(0).toUpperCase() + tier.slice(1);

/** The same words for a screen reader, with the units spelled out. */
export const unitsSpoken = (words: string) => words.replace(/\bmi\b/g, "miles").replace(/\bkm\b/g, "kilometers");

const plural = (n: number, one: string) => `${n} ${n === 1 ? one : `${one}s`}`;
const counted = (n: number) => plural(n, "counted workout");
const more = (n: number) => counted(n).replace(" ", " more ");

const VERBS: Record<string, string> = { run: "run", walk: "walk", hike: "hike", cycle: "ride" };
const NOUNS: Record<string, string> = { run: "running", walk: "walking", hike: "hiking", cycle: "cycling" };
const doing = (goal: DistanceGoal, words: Record<string, string>) => andList(goal.activities.map((a) => words[a] ?? a));

const METERS = { km: 1000, miles: 1609.344 };
/** A distance in tenths. What is done is rounded down and what is left up, so nothing looks finished before it is. */
const far = (meters: number, unit: keyof typeof METERS, round: (n: number) => number) => String(round(Number(((meters / METERS[unit]) * 10).toFixed(4))) / 10);

export type Level = {
  tier: string;
  points: number;
  /** What it takes, one line for each way to get there: "5 counted workouts", or "Run 25 km", "or walk and hike 40 km". */
  goal: string[];
  /** The same with how far I am: "Run 4.2 of 25 km", "or walk and hike 10 of 40 km". */
  progress: string[];
  /** The same as a share of the way, 0 to 1. */
  share: number;
  /** What is still missing: "3 more counted workouts". */
  left: string;
  reached: boolean;
  /** The one that pays. Only the highest does. */
  best: boolean;
};

/** The levels of a challenge, the one with the fewest points first. */
export function levelsOf(c: Pick<TieredChallenge, "config" | "accepted_workouts" | "distance_m" | "tier">, miles: boolean): Level[] {
  const unit = miles ? "miles" : "km";
  const line = (goal: DistanceGoal, i: number, done: string) => {
    const words = `${doing(goal, VERBS)} ${done}${far(goal.target, unit, Math.round)} ${miles ? "mi" : "km"}`;
    return i > 0 ? `or ${words}` : tierLabel(words);
  };
  const { tiers, distance_goals: goals } = c.config;
  const way = (tier: ChallengeTier): Pick<Level, "goal" | "progress" | "share" | "left"> => {
    if (tier.measure === "accepted_workouts") {
      const done = Math.min(c.accepted_workouts, tier.target);
      const missing = tier.target - done;
      return {
        goal: [counted(tier.target)],
        progress: [`${done} of ${counted(tier.target)}`],
        share: tier.target > 0 ? done / tier.target : 1,
        left: done > 0 ? more(missing) : counted(missing),
      };
    }
    // Any one of them is enough, and they don't add up.
    const ways = goals.map((goal) => ({ goal, done: Math.min(c.distance_m[goal.key] ?? 0, goal.target) }));
    const nearest = ways.reduce((a, b) => (b.done / b.goal.target > a.done / a.goal.target ? b : a), ways[0]);
    return {
      goal: ways.map(({ goal }, i) => line(goal, i, "")),
      progress: ways.map(({ goal, done }, i) => line(goal, i, `${far(done, unit, Math.floor)} of `)),
      share: nearest ? nearest.done / nearest.goal.target : 0,
      left: nearest ? `${far(nearest.goal.target - nearest.done, unit, Math.ceil)} ${unit} of ${doing(nearest.goal, NOUNS)}` : "",
    };
  };
  return [...tiers]
    .sort((a, b) => a.points - b.points)
    .map((tier) => {
      const best = tier.tier === c.tier;
      const all = way(tier);
      return { tier: tier.tier, points: tier.points, ...all, share: best ? 1 : all.share, reached: best || all.share >= 1, best };
    });
}

/** What comes next: the level after the one that pays, or that there is none. */
export function nextStep(levels: readonly Level[]): string | null {
  const best = levels.find((l) => l.best);
  const next = levels.find((l) => !l.reached && l.points > (best?.points ?? 0));
  if (next) return `${next.left} to ${tierLabel(next.tier)}`;
  return best ? `${tierLabel(best.tier)} is yours this week` : null;
}

/** "4 days left" / "Last day", from the server's end of the week (exclusive). */
export function timeLeft(weekEndsAt: string, now: Date): string {
  const ms = new Date(weekEndsAt).getTime() - now.getTime();
  if (!(ms > 0)) return "Week over";
  const days = Math.ceil(ms / 86_400_000);
  return days <= 1 ? "Last day" : `${days} days left`;
}

type Joining = Pick<MyChallenge, "joined" | "join_blocked" | "joined_next_week">;
const openNow = (c: Joining) => !c.joined && c.join_blocked === null;
const openNext = (c: Joining) => !openNow(c) && !c.joined_next_week && c.join_blocked !== "not_in_squad";

/** Whether I am in any of this week's, and which ones I could still join: this week's while they are open, otherwise the next. */
export function joining<C extends Joining>(all: readonly C[]) {
  const now = all.filter(openNow);
  const next = all.filter(openNext);
  return {
    in: all.some((c) => c.joined),
    /** Signed up for next week. */
    next: all.some((c) => c.joined_next_week),
    open: now.length > 0 ? { week: "current" as ChallengeWeek, challenges: now } : next.length > 0 ? { week: "next" as ChallengeWeek, challenges: next } : null,
  };
}

/** One tap joins all that are open. A single one is called by its name. */
export function joinLabel(titles: readonly string[], week: ChallengeWeek): string {
  if (titles.length === 1) return `Join ${titles[0]}${week === "next" ? " next week" : ""}`;
  return week === "current" ? "Join this week’s challenges" : "Join next week’s challenges";
}

/** The words over the page: how much time is left and what comes next, or when I can be in. */
export function weekWords(all: readonly MyChallenge[], miles: boolean, now: Date): { title: string; line: string | null } {
  const [first] = all;
  if (!first) return { title: "This week", line: null };
  const { in: mine, next, open } = joining(all);
  if (mine) {
    const tiered = all.find((c): c is TieredChallenge => c.kind === "individual_tiered" && c.joined);
    const squad = all.find((c): c is SquadChallenge => c.kind === "squad_participation" && c.joined);
    return { title: timeLeft(first.week_ends_at, now), line: tiered ? nextStep(levelsOf(tiered, miles)) : squad ? squadWords(squad).mine : null };
  }
  if (open?.week === "current") return { title: "This week", line: `Open to join ${until(new Date(first.join_closes_at), now)}` };
  return { title: "Next week", line: next ? "You’re in from Monday" : open ? "Join now and you’re in from Monday" : null };
}

/** How the squad is doing, and my own part in it. */
export function squadWords(c: SquadChallenge): { squad: string | null; mine: string | null } {
  const { workouts_each: each, points, min_roster: least } = c.config;
  const { squad_roster: roster, squad_required: required, squad_qualified: done } = c;
  const missing = Math.max(0, each - c.accepted_workouts);
  const mine = !c.joined ? null : missing === 0 ? "Your part is done" : `Your part: ${c.accepted_workouts} of ${counted(each)}`;
  if (roster === null || required === null || done === null) return { squad: null, mine };
  if (c.tier) return { squad: "Your squad made it", mine: c.points > 0 ? `${c.points} points for you` : mine };
  if (roster < least) return { squad: `It takes at least ${least} of you when the week begins`, mine: null };
  if (done >= required) return { squad: "Your squad made it", mine: c.joined && missing > 0 ? `${more(missing)} and the ${points} points are yours too` : mine };
  return { squad: `${required} of you are needed, ${done === 0 ? "nobody is done yet" : `${done} ${done === 1 ? "is" : "are"} done`}`, mine };
}

/** Why I can't be in one of them this week. `others`: whether I am in another one. If not, the page says already that it is too late. */
export function whyNot(c: Joining, others: boolean): string | null {
  if (c.joined) return null;
  switch (c.join_blocked) {
    case "join_window_closed":
      return others ? "Joining for this week has closed." : null;
    case "not_in_squad":
      return "This one takes a squad.";
    case "joined_squad_mid_week":
      return "You joined your squad after this week began. From next week you can take part.";
    case "too_many_challenges":
      return "You’re already in as many challenges as one week can have.";
    default:
      return null;
  }
}

/** When joining closes: "Tuesday at 6:00 PM". */
export function closingTime(at: string): string {
  const closes = new Date(at);
  return `${closes.toLocaleDateString(undefined, { weekday: "long" })} at ${closes.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}`;
}

const JOIN_ERRORS: Record<string, string> = {
  join_window_closed: "Joining this week has just closed. You can join next week’s now.",
  too_many_challenges: "You’re already in as many challenges as one week can have.",
  not_in_squad: "Join a squad first.",
  joined_squad_mid_week: "You joined your squad after this week began. You can join next week’s.",
  timezone_required: "Set your home time zone in Settings first.",
  challenge_not_running: "This challenge isn’t running that week.",
  challenge_not_found: "This challenge no longer exists.",
  not_signed_in: "Please sign in again.",
};

export function joinErrorMessage(error: { message?: string } | null | undefined): string {
  return JOIN_ERRORS[error?.message?.trim() ?? ""] ?? causeMessage(error);
}
