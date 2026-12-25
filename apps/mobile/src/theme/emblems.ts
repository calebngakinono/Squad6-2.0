import { emblems, emblemSets } from "./print-files";

export type Emblem = { scene: keyof typeof emblems; set: keyof (typeof emblems)["summit"]["small"] };

const scenes = Object.keys(emblems) as Emblem["scene"][];
const sets = Object.keys(emblemSets) as Emblem["set"][];

/**
 * A squad's emblem: one of twelve scenes in one of eight color sets. It follows from the squad's id, so everyone sees
 * the same one, and it stays when the squad changes its name.
 */
export function emblemOf(squadId: string): Emblem {
  let hash = 0x811c9dc5; // FNV-1a
  for (let i = 0; i < squadId.length; i++) hash = Math.imul(hash ^ squadId.charCodeAt(i), 0x01000193) >>> 0;
  return { scene: scenes[hash % scenes.length], set: sets[Math.floor(hash / scenes.length) % sets.length] };
}
