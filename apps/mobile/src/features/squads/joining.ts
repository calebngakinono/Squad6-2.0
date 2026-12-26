import type { Lamp } from "@/components/lantern-lake";
import { dayLabel } from "@/features/history/view";
import { deviceToday } from "@/lib/today";
import { lampsOutside, placesOpen, SQUAD_MAX } from "./invite";

// The ways into a squad: what somebody finds behind an invite code, and what they see while they wait. Pure, so it is unit-tested.

/** Where somebody stands with a squad. */
export type Standing = {
  /** The squad this person is in already. */
  mine: { id: string; name: string } | null;
  /** Their request to this squad, while the captain hasn't decided. */
  request: string | null;
};

export type Invitation = Standing & {
  squad: { id: string; name: string; city: string; members: number };
  /** What the squad says about itself. */
  about: string | null;
};
type At = Standing & { squad: Pick<Invitation["squad"], "id" | "members"> };

/** `open`: they can ask to join. Otherwise what stands in the way, or that they have asked. */
export type Door = "open" | "asked" | "full" | "mine" | "elsewhere";

export function doorOf({ squad, mine, request }: At): Door {
  if (mine) return mine.id === squad.id ? "mine" : "elsewhere";
  if (request) return "asked";
  return squad.members >= SQUAD_MAX ? "full" : "open";
}

/** The squad's lanterns behind that door. The first empty hook is only about somebody who could hang there. */
export const lampsAt = (door: Door, members: number): Lamp[] => lampsOutside(members, door === "open" ? "you" : door === "asked" ? "asked" : "open");

/** "4 athletes, 2 places open". */
export function whoIsIn(members: number): string {
  const athletes = `${members} ${members === 1 ? "athlete" : "athletes"}`;
  return members >= SQUAD_MAX ? athletes : `${athletes}, ${placesOpen(members)}`;
}

/** What to know when it isn't simply open. */
export function doorWords(door: Exclude<Door, "open">, { squad, mine }: At): { title: string; text: string } {
  const full = squad.members >= SQUAD_MAX;
  switch (door) {
    case "asked":
      return {
        title: "You’ve asked to join",
        text: full
          ? "All six places are taken right now. Your request stays with the captain in case one opens up."
          : "The captain sees your request on their Squad tab. Once they say yes, you’ll find this squad on yours. Meanwhile your workouts keep counting for you.",
      };
    case "full":
      return { title: "This squad is full", text: "All six places are taken. Whoever invited you can tell you when one opens up. Or start a squad of your own." };
    case "mine":
      return { title: "This is your squad", text: full ? "You’re all here already." : "The code is for somebody you’d like to train with. Pass it on." };
    case "elsewhere":
      return { title: `You’re in ${mine!.name}`, text: "One squad at a time. You’d have to leave yours before you can ask here." };
  }
}

/** The top of the Squad tab for somebody without a squad. */
export function seekingWords(asked: readonly { squadName: string }[]): { title: string; line: string } {
  if (asked.length === 0) return { title: "Find your squad", line: "Six people. One mission. Show up." };
  return { title: "Waiting for a yes", line: asked.length === 1 ? `${asked[0].squadName} has your request.` : `${asked.length} squads have your request.` };
}

/** "Asked today", "Asked on Mon, Dec 21". */
export function askedWhen(createdAt: string, today: Date): string {
  const day = dayLabel(deviceToday(new Date(createdAt)), today);
  return day === "Today" || day === "Yesterday" ? `Asked ${day.toLowerCase()}` : `Asked on ${day}`;
}
