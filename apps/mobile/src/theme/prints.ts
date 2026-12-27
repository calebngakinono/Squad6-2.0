import { periodById, type EarnedAchievement, type SeasonType } from "@squad-six/shared";
import { cups, places, prints, type metals } from "./print-files";

// Squad Six's own artwork: small prints drawn in code (design/assets), one for every achievement. The server names
// the artwork ("badge:workouts-100", "trophy:squad-city-1"); this file says which one that is. Each comes as a drawing,
// sharp at any size, and as ready-made pictures: a small one for lists and a medium one for a shelf.

/** A flat shape in one ink (color, path, opacity), or shapes shown only inside an outline. */
export type Layer = [color: string, path: string, opacity?: number] | { clip: string; art: Layer[] };
export type Drawing = {
  size: [number, number];
  edge: string;
  sky: { d: string; tilt: number; stops: [at: number, color: string][] };
  art: Layer[];
  /** A milestone's number in the corner. */
  number?: [color: string, path: string];
};

/** The cream every print has for its number and its words. */
export const CREAM = "#FFF1DF";

/** A print, or for a championship the season's own place with a cup in gold, silver or bronze in front of it. */
export type Artwork = Pictures & {
  drawing: () => Drawing;
  /** The first proof, ready-made for dark and for light paper. A title has none. */
  proof?: Record<"dark" | "light", () => number>;
  cup?: Pictures & { drawing: () => Pick<Drawing, "art">; metal: Metal };
};
type Metal = keyof typeof metals;
type Pictures = { small: () => number; medium: () => number };

const has = <T extends object>(all: T, name: string): name is Extract<keyof T, string> => Object.hasOwn(all, name);

/** The season a period belongs to, or null for a month and for anything that isn't a period. */
function seasonIn(periodId: string | null | undefined): SeasonType | null {
  try {
    return periodId ? (periodById(periodId).seasonType ?? null) : null;
  } catch {
    return null;
  }
}

/** The cup of a title: "trophy:squad-city-1" is the squads' city cup in gold. Null for everything else. */
export function cupOf(name: string): { name: keyof typeof cups; metal: Metal } | null {
  const [, squad, place, rank] = /^trophy:(squad-)?(city|national)-([123])$/.exec(name) ?? [];
  const cup = `${place}${squad ? "-squad" : ""}`;
  return has(cups, cup) ? { name: cup, metal: Number(rank) as Metal } : null;
}

/**
 * The drawing for an achievement. `periodId` is the season a title was won in, which decides where its cup stands.
 * Null for artwork this version of the app doesn't have yet: say it in words then.
 */
export function artworkFor(name: string, periodId?: string | null): Artwork | null {
  const title = cupOf(name);
  if (title) {
    const { drawing, small, medium } = cups[title.name];
    return { ...places[seasonIn(periodId) ?? "winter"], cup: { drawing, small: small[title.metal], medium: medium[title.metal], metal: title.metal } };
  }
  const print = name.replace(/^(badge|award):/, "").replaceAll("-", "_");
  return has(prints, print) ? prints[print] : null;
}

/** The edition printed on it: "DEC ’26" for a month, "WINTER ’27" for a season. */
export function editionOf(periodId: string | null | undefined): string | null {
  if (!periodId) return null;
  try {
    const period = periodById(periodId);
    const [name, year] = period.name.split(" ");
    return `${period.seasonType ? name : name.slice(0, 3)} ’${year.slice(-2)}`.toUpperCase();
  } catch {
    return null;
  }
}

/** What stands in the corner of someone's print: its edition, or for one of the first athletes their own number. */
export const wordsOn = ({ period_id, stats }: Pick<EarnedAchievement, "period_id" | "stats">): string | null =>
  editionOf(period_id) ?? (typeof stats.number === "number" ? `NO. ${stats.number.toLocaleString("en-US")}` : null);
