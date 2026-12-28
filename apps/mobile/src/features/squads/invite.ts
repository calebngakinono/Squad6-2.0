import type { Lamp } from "@/components/lantern-lake";
import { inviteLink } from "./errors";

// Words for inviting people into a squad. Pure (no React Native), so they are unit-tested.

export const SQUAD_MAX = 6;
/** A squad is ranked once it has this many members (squad_standings). */
export const RANKED_AT = 4;

const people = (n: number) => `${n} more ${n === 1 ? "athlete" : "athletes"}`;

/**
 * The reason to invite, for a squad that still has room. Below four members it is about getting
 * ranked; from four up, about the seats left. Null when the squad is full.
 */
export function inviteReason(squadName: string, members: number): string | null {
  if (members >= SQUAD_MAX) return null;
  if (members < RANKED_AT) return `${people(RANKED_AT - members)} and ${squadName} gets ranked.`;
  const open = SQUAD_MAX - members;
  return `Room for ${open} more.`;
}

/** "RQ2B 9KZU": a code as people read it out and type it. */
export const inTwo = (code: string) => `${code.slice(0, 4)} ${code.slice(4)}`;
/** The same for a screen reader, letter by letter. */
export const spelledOut = (code: string) => [code.slice(0, 4), code.slice(4)].map((half) => half.split("").join(" ")).join(", ");

/** The text that goes with an invitation. */
export function inviteMessage(squadName: string, code: string): string {
  return `There’s a place for you in ${squadName} on Squad Six. Code: ${inTwo(code)}\n${inviteLink(code)}`;
}

/** What happens to a code somebody uses. */
export const whoDecides = (captain: boolean) => `Whoever uses it asks to join, and ${captain ? "you decide" : "the captain decides"}.`;

/** "2 places open". */
export function placesOpen(members: number): string {
  const open = SQUAD_MAX - members;
  return `${open} ${open === 1 ? "place" : "places"} open`;
}

/**
 * The squad's lanterns for somebody who isn't in it. Every one of them is lit: who has trained today is the squad's own
 * business. The first open place is the one it is about.
 */
export const lampsOutside = (members: number, first: Extract<Lamp, "you" | "asked" | "open">): Lamp[] =>
  Array.from({ length: SQUAD_MAX }, (_, i) => (i < members ? "lit" : i === members ? first : "open"));
