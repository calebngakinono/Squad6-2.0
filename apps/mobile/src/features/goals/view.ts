// Pure helpers for the weekly goal (kept free of React Native so they can be unit-tested). The goal
// is about showing up: no points, and no words like "missed" or "behind".

export const SQUAD_SIZE = 6;

export function initials(name: string | null): string {
  const words = (name ?? "").trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "?";
  const letters = words.length === 1 ? [...words[0]].slice(0, 1) : [[...words[0]][0], [...words[words.length - 1]][0]];
  return letters.join("").toUpperCase();
}

/** What a teammate is called where there is little room: "Noor". */
export const firstName = (name: string | null | undefined, unnamed = "Athlete"): string => name?.trim().split(/\s+/)[0] || unnamed;

/** "2 of 4 days", or "2 days" when there is no goal. Days past the goal still count ("5 of 4 days"). */
export function goalLabel(days: number, goal: number | null): string {
  const unit = (n: number) => (n === 1 ? "day" : "days");
  return goal === null ? `${days} ${unit(days)}` : `${days} of ${goal} ${unit(goal)}`;
}
