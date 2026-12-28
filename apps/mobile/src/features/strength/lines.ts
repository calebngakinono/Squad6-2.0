import { joinParts } from "@squad-six/shared";
import { isDone, type Coach, type NextSet, type Plan, type PlanItem, type PlanSet } from "./plan";
import type { SetValues } from "./records";
import { formatSeconds, formatWeight, fromKg, trim, weightStep, type WeightUnit } from "./units";

// What an exercise in a plan says about itself, in words. Pure, so it is unit-tested.

const range = ([lo, hi]: readonly [number, number]) => (lo === hi ? `${lo}` : `${lo}–${hi}`);

/** What each set aims for: "8–12 reps", "30–45 seconds". */
export const aimLine = (item: Pick<PlanItem, "target" | "measure">): string | null => (item.target ? `${range(item.target)} ${item.measure === "time" ? "seconds" : "reps"}` : null);

/** "3 × 8–12 reps", "3 × 30–45s". */
export function targetLine(item: PlanItem): string | null {
  if (!item.target) return null;
  return `${item.sets.length} × ${range(item.target)}${item.measure === "time" ? "s" : " reps"}`;
}

/** One set in as few signs as it takes ("135×8", "12", "45s"), and as a voice says it. */
export function setLine(item: Pick<PlanItem, "measure" | "loaded">, set: SetValues, unit: WeightUnit): { text: string; spoken: string } {
  if (item.measure === "time") return set.seconds === null ? NO_NUMBERS : { text: formatSeconds(set.seconds), spoken: formatSeconds(set.seconds) };
  if (set.reps === null) return NO_NUMBERS;
  const reps = `${set.reps} ${set.reps === 1 ? "rep" : "reps"}`;
  if (!item.loaded || set.weightKg === null) return { text: `${set.reps}`, spoken: reps };
  return { text: `${trim(fromKg(set.weightKg, unit))}×${set.reps}`, spoken: `${formatWeight(set.weightKg, unit)}, ${reps}` };
}
const NO_NUMBERS = { text: "–", spoken: "no numbers yet" };

const count = (plan: Plan) => {
  const sets = plan.items.flatMap((i) => i.sets);
  return { done: sets.filter(isDone).length, all: sets.length };
};

/** Points need this many logged sets (docs/scoring-proposal.md §1.2.1). The server decides; this only says so in time. */
const SETS_FOR_POINTS = 6;

/** What someone should know before they finish: what is logged, and whether that can earn points. */
export function finishLine(plan: Plan): string {
  const { done, all } = count(plan);
  const logged = done === 0 ? "No sets are logged." : done < all ? `${done} of ${all} sets are logged.` : done === 1 ? "One set is logged." : `All ${done} sets are logged.`;
  return done < SETS_FOR_POINTS ? `${logged} Points need at least six.` : logged;
}

/** How far a workout is. */
export function progressLine(plan: Plan): string {
  const { done, all } = count(plan);
  return done < all ? `${done} of ${all} sets done` : all === 1 ? "The set is done" : `All ${all} sets done`;
}

/** "set 3 of 4". */
export const setOf = ({ item, index }: NextSet): string => `set ${index + 1} of ${item.sets.length}`;

/** What comes after a rest, for someone who isn't looking at the workout. */
export const nextLine = (next: NextSet): string => `Next: ${next.item.name}, ${setOf(next)}`;

/** What someone needs to hear during a timed set. */
export function holdLine(phase: "ready" | "holding" | "reached", aim: number | null): string {
  if (phase === "ready") return "Get into position";
  if (phase === "reached") return `${aim} seconds reached`;
  return aim ? `Aim for ${aim} seconds` : "Stop when you're done";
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
