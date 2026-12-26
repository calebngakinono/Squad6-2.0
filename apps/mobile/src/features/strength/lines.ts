import { joinParts } from "@squad-six/shared";
import type { Coach, PlanItem, PlanSet } from "./plan";
import type { SetValues } from "./records";
import { formatSeconds, formatWeight, fromKg, trim, weightStep, type WeightUnit } from "./units";

// What an exercise in a plan says about itself, in words. Pure, so it is unit-tested.

/** "3 × 8–12 reps", "3 × 30–45s". */
export function targetLine(item: PlanItem): string | null {
  if (!item.target) return null;
  const [lo, hi] = item.target;
  const range = lo === hi ? `${lo}` : `${lo}–${hi}`;
  return item.measure === "time" ? `${item.sets.length} × ${range}s` : `${item.sets.length} × ${range} reps`;
}

/** Sets as they were done, in order: "60 kg × 8, 8 ∙ 55 kg × 10", "12, 10 reps", "45s, 1:30". */
export function setsLine(sets: readonly SetValues[], unit: WeightUnit): string {
  const runs: SetValues[][] = [];
  for (const s of sets) {
    const run = runs.at(-1);
    if (run && (run[0].weightKg || 0) === (s.weightKg || 0) && (run[0].seconds === null) === (s.seconds === null)) run.push(s);
    else runs.push([s]);
  }
  return joinParts(
    ...runs.map((run) => {
      if (run[0].seconds !== null) return run.map((s) => formatSeconds(s.seconds ?? 0)).join(", ");
      const reps = run.map((s) => s.reps ?? 0);
      return run[0].weightKg ? `${formatWeight(run[0].weightKg, unit)} × ${reps.join(", ")}` : `${reps.join(", ")} ${reps.length === 1 && reps[0] === 1 ? "rep" : "reps"}`;
    }),
  );
}

/** "Last time 60 kg × 8, 8, 7" (what was actually logged). */
export function lastTimeLine(item: PlanItem, unit: WeightUnit): string | null {
  return item.last && item.last.sets.length > 0 ? `Last time ${setsLine(item.last.sets, unit)}` : null;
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
