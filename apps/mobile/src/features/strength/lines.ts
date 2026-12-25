import type { Coach, PlanItem, PlanSet } from "./plan";
import { formatSeconds, formatWeight, fromKg, trim, weightStep, type WeightUnit } from "./units";

// What an exercise in a plan says about itself, in words. Pure, so it is unit-tested.

/** "3 × 8–12 reps", "3 × 30–45s". */
export function targetLine(item: PlanItem): string | null {
  if (!item.target) return null;
  const [lo, hi] = item.target;
  const range = lo === hi ? `${lo}` : `${lo}–${hi}`;
  return item.measure === "time" ? `${item.sets.length} × ${range}s` : `${item.sets.length} × ${range} reps`;
}

/** "Last time 60 kg × 8, 8, 7" (what was actually logged). */
export function lastTimeLine(item: PlanItem, unit: WeightUnit): string | null {
  if (!item.last || item.last.sets.length === 0) return null;
  const amounts = item.last.sets.map((s) => (item.measure === "time" ? formatSeconds(s.seconds ?? 0) : String(s.reps ?? 0))).join(", ");
  const top = heaviest(item.last.sets);
  return top > 0 ? `Last time ${formatWeight(top, unit)} × ${amounts}` : `Last time ${amounts}`;
}

const heaviest = (sets: readonly Pick<PlanSet, "weightKg">[]) => Math.max(0, ...sets.map((s) => s.weightKg ?? 0));

/** The weight to lift, without its unit: "60", or "50–60" when the sets differ. Null until there is one. */
export function weightLine(item: PlanItem, unit: WeightUnit): string | null {
  const weights = item.sets.map((s) => s.weightKg).filter((w): w is number => !!w);
  if (!item.loaded || weights.length === 0) return null;
  const lo = fromKg(Math.min(...weights), unit);
  const hi = fromKg(Math.max(...weights), unit);
  return lo === hi ? trim(lo) : `${trim(lo)}–${trim(hi)}`;
}

/**
 * What is different from the usual today. A note about a weight is only true while that weight is the one planned, so
 * it goes when the person picks another.
 */
export function notesOf(item: PlanItem, unit: WeightUnit): Coach[] {
  const planned = heaviest(item.sets);
  const step = weightStep(unit);
  const up: Coach[] =
    item.progressed && item.last && Math.abs(fromKg(planned, unit) - fromKg(heaviest(item.last.sets), unit) - step) < 0.05
      ? [{ tone: "up", short: `Up ${trim(step)} ${unit}`, text: `Up ${trim(step)} ${unit}: you reached the top of the range on every set last time.` }]
      : [];
  return [...up, ...(item.coach ?? []).filter((c) => c.kg === undefined || c.kg === planned)];
}
