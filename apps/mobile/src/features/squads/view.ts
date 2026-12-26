import type { SquadCommitments } from "@squad-six/shared";
import { firstName } from "@/features/goals/view";
import type { Member, MySquad } from "./api";

// What Squad settings and the commitments say about people. Pure, so it is unit-tested.

export const nameOf = (member: Pick<Member, "name">) => member.name?.trim() || "Athlete";

const day = (iso: string, timeZone?: string) => new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone });

/** Doesn't break: a date belongs on one line. */
const NBSP = "\u00A0";

/** Where someone lives and since when they are here ("Denver, Colorado", "since Dec 8"), with the year once it isn't this one. */
export function memberFacts({ city, joinedAt }: Pick<Member, "city" | "joinedAt">, now: Date, timeZone?: string): string[] {
  const year = (at: Date) => at.toLocaleDateString("en-US", { year: "numeric", timeZone });
  const joined = new Date(joinedAt);
  const since = `since ${day(joinedAt, timeZone)}${year(joined) === year(now) ? "" : `, ${year(joined)}`}`.replaceAll(" ", NBSP);
  return city ? [city, since] : [`In the squad ${since}`];
}

/** The captain first, then everybody in the order they came. */
export const inOrder = (members: readonly Member[]): Member[] => [...members].sort((a, b) => Number(b.role === "captain") - Number(a.role === "captain"));

/** Who has agreed to the commitments as they are now, me first. */
export const whoAgreed = (members: readonly Member[], version: number, userId: string): Member[] =>
  members.filter((m) => m.agreed >= version).sort((a, b) => Number(b.userId === userId) - Number(a.userId === userId));

/** The squad has changed what it agrees on since I last agreed. */
export const mustRead = (squad: Pick<MySquad, "members">, commitments: Pick<SquadCommitments, "version"> | null | undefined, userId: string): boolean =>
  !!commitments && squad.members.some((m) => m.userId === userId && m.agreed < commitments.version);

/**
 * What leaving means, before anyone does. The points rule and the week's wait are the server's (`request_to_join`): the wait
 * is only for another squad, and not when this one closes.
 */
export function leavingWords({ members, myRole }: Pick<MySquad, "members" | "myRole">, userId: string): string {
  const others = members.filter((m) => m.userId !== userId);
  if (others.length === 0) return "You’re the last one here, so the squad closes. You keep your points.";
  const next = myRole === "captain" ? `${firstName(others[0].name)} becomes captain. ` : "";
  return `${next}You keep your points, and the squad keeps what you earned for it. You can ask to come back whenever you like. A different squad has to wait a week.`;
}
