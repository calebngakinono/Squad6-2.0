import type { Ink } from "@/components/scenery";
import { metals } from "@/theme/print-files";

const METAL: Record<string, 1 | 2 | 3> = { gold: 1, silver: 2, bronze: 3 };

/** The inks of a mountain in the metal of its level, lit like the peaks on the coins (design/assets/prints/medals.mjs). */
export function struckIn(tier: string): Ink {
  const { glint, top, mid, deep, line } = metals[METAL[tier] ?? 1];
  return { lit: glint, gold: top, half: mid, rock: line, shade: deep, ice: mid, deep: line };
}
