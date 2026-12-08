import { SEP } from "@squad-six/shared";
import type { ChallengeTier, ChallengeWeek, DistanceGoal, MyChallenge } from "@squad-six/shared";
import { causeMessage } from "@/lib/errors";

// Display helpers for the challenges screen. Pure, so they are unit-tested. Nothing here decides a tier
// or a point: those come from the server (my_challenges). These only turn the server's numbers into words.

const TIER_LABELS: Record<string, string> = { bronze: "Bronze", silver: "Silver", gold: "Gold", complete: "Complete" };
export const tierLabel = (tier: string) => TIER_LABELS[tier] ?? tier.charAt(0).toUpperCase() + tier.slice(1);

export const formatKm = (metres: number) => (metres / 1000).toFixed(1);

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

const ACTIVITY_VERBS: Record<string, string> = { run: "run", walk: "walk", hike: "hike", cycle: "ride" };
const ACTIVITY_NOUNS: Record<string, string> = { run: "running", walk: "walking", hike: "hiking", cycle: "cycling" };
const andList = (words: string[]) =>
  words.length <= 1 ? (words[0] ?? "") : `${words.slice(0, -1).join(", ")} and ${words[words.length - 1]}`;
const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const wholeKm = (metres: number) => formatKm(metres).replace(/\.0$/, "");

/** "Running" / "Walking and hiking": the label for a distance goal's progress. */
export function goalLabel(goal: DistanceGoal): string {
  return capitalize(andList(goal.activities.map((a) => ACTIVITY_NOUNS[a] ?? a)));
}

/** "3 counted workouts" / "Run 25 km, or walk and hike 40 km". */
export function tierGoal(tier: ChallengeTier, goals: DistanceGoal[]): string {
  if (tier.measure === "accepted_workouts") return plural(tier.target, "counted workout");
  const phrases = goals.map((g) => `${andList(g.activities.map((a) => ACTIVITY_VERBS[a] ?? a))} ${wholeKm(g.target)} km`);
  return capitalize(phrases.join(", or "));
}

/** Whether a tier row should look reached: the tier the server reported, and the cheaper ones below it. */
export function tierReached(tiers: ChallengeTier[], reported: string | null, tier: ChallengeTier): boolean {
  const top = tiers.find((t) => t.tier === reported);
  return !!top && tier.points <= top.points;
}

/** "3 workouts" / "Distance": the short goal under a medal. The full wording is tierGoal. */
export function tierShortGoal(tier: ChallengeTier): string {
  return tier.measure === "accepted_workouts" ? plural(tier.target, "workout") : "Distance";
}

/** How full a progress bar is, 0 to 1. */
export const share = (value: number, target: number) => (target > 0 ? Math.min(1, Math.max(0, value / target)) : 0);

/**
 * The workout count to aim for: the next workout level not reached yet, or the top workout level once
 * they all are. Null when the challenge has no workout levels.
 */
export function workoutTarget(tiers: ChallengeTier[], reported: string | null): { tier: string; target: number } | null {
  const counted = tiers.flatMap((t) => (t.measure === "accepted_workouts" ? [t] : []));
  const next = counted.find((t) => !tierReached(tiers, reported, t)) ?? counted[counted.length - 1];
  return next ? { tier: next.tier, target: next.target } : null;
}

/** "4 days left" / "Last day", from the server's end of the week (exclusive). */
export function timeLeft(weekEndsAt: string, now: Date): string {
  const ms = new Date(weekEndsAt).getTime() - now.getTime();
  if (!(ms > 0)) return "Week over";
  const days = Math.ceil(ms / 86_400_000);
  return days <= 1 ? "Last day" : `${days} days left`;
}

/** Challenge points paid this week, across challenges (the server already applied the weekly cap). */
export const weekPoints = (challenges: Pick<MyChallenge, "points">[]) => challenges.reduce((sum, c) => sum + c.points, 0);

/** One seat per squad member when the week started; the first `squad_qualified` have done their part. */
export function squadSeats(c: Pick<MyChallenge, "squad_roster" | "squad_qualified">): boolean[] {
  if (!c.squad_roster || c.squad_qualified == null) return [];
  return Array.from({ length: c.squad_roster }, (_, i) => i < (c.squad_qualified ?? 0));
}

/** "Join Squad week" / "Join Squad week next week". */
export function joinLabel(title: string, week: ChallengeWeek): string {
  return week === "current" ? `Join ${title}` : `Join ${title} next week`;
}

/** The squad line: how many members are needed and how many have done it, as the server counted. */
export function squadProgress(c: Pick<MyChallenge, "squad_roster" | "squad_required" | "squad_qualified">): string | null {
  if (c.squad_roster == null || c.squad_required == null || c.squad_qualified == null) return null;
  // Not in the squad when the week started (roster 0): "0 of 0 needed" reads as broken, and the card already
  // says they can take part from next week.
  if (c.squad_roster === 0) return null;
  return `${c.squad_qualified} of ${c.squad_required} needed${SEP}squad of ${c.squad_roster} when the week started`;
}

/** The Join button to offer, if any. */
export function joinAction(c: Pick<MyChallenge, "joined" | "join_blocked" | "joined_next_week">): { label: string; week: ChallengeWeek } | null {
  if (!c.joined && c.join_blocked === null) return { label: "Join this week", week: "current" };
  if (c.joined_next_week || c.join_blocked === "not_in_squad") return null;
  return { label: "Join next week", week: "next" };
}

/** A short note under a challenge the athlete hasn't joined this week. */
export function joinNote(c: Pick<MyChallenge, "joined" | "join_blocked" | "joined_next_week">): string | null {
  if (c.joined) return null;
  if (c.joined_next_week) return "You're in for next week.";
  switch (c.join_blocked) {
    case "join_window_closed":
      return "Joining closes on Tuesday at 6 pm. You can join next week's now.";
    case "too_many_challenges":
      return "You're already in 3 challenges this week.";
    case "not_in_squad":
      return "Join a squad to take part.";
    case "joined_squad_mid_week":
      return "You joined your squad after this week started, so you can take part from next week.";
    default:
      return "Only workouts you start after joining count.";
  }
}

const JOIN_ERRORS: Record<string, string> = {
  join_window_closed: "This week's challenge closed for joining on Tuesday at 6 pm.",
  too_many_challenges: "You can be in at most 3 challenges a week.",
  not_in_squad: "Join a squad first.",
  joined_squad_mid_week: "You joined your squad after this week started. Join next week's instead.",
  timezone_required: "Set your home time zone in Settings first.",
  challenge_not_running: "This challenge isn't running that week.",
  challenge_not_found: "This challenge no longer exists.",
  not_signed_in: "Please sign in again.",
};

export function joinErrorMessage(error: { message?: string } | null | undefined): string {
  const code = error?.message?.trim() ?? "";
  return JOIN_ERRORS[code] ?? causeMessage(error);
}
