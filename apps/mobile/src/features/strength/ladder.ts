import { canDo, EQUIPMENT_LABEL, EXERCISES, type Equipment, type Exercise, type Kit } from "./library";
import { avoidedBy, historyKey, levelRank, prescribe, type BuildContext } from "./templates";

// Calisthenics progression: moving up a bodyweight ladder (knee push-up → push-up → feet-elevated...).
// Reps climb inside the range first; once every set reaches the top of it, the next step takes over and
// the reps start low again. Nothing is stored: the step is worked out from the person's own logged sets
// each time, so it is the same on every device and follows what they really did. Rules and sources:
// docs/training-programming.md ("Bodyweight and calisthenics").

type Ctx = Pick<BuildContext, "history" | "level" | "goal" | "limitations">;

/** Fewest sets that count as a real test of a step. */
const MIN_SETS = 2;

/**
 * A step is done when last time, over at least two sets, every set reached the top of the main-work range
 * for the person's level (10 reps for a beginner, 15 intermediate, 20 advanced; the hold or hard-move
 * equivalents). The same bar whether the exercise led the session or came later as supporting work, so
 * the step never bounces back because it was last done lighter in another session.
 */
export function cleared(e: Exercise, ctx: Ctx): boolean {
  return !!e.progression && atTop(e, ctx);
}

/** Every set last time reached the top of the main-work range (bodyweight only: weights progress by weight). */
function atTop(e: Exercise, ctx: Ctx): boolean {
  if (e.loaded) return false;
  const last = ctx.history.get(historyKey(e.name));
  if (!last) return false;
  const p = prescribe(e, "main", ctx.level, ctx.goal);
  const amount = (s: (typeof last.sets)[number]) => (e.measure === "time" ? s.seconds : s.reps) ?? 0;
  return last.sets.length >= MIN_SETS && last.sets.every((s) => amount(s) >= p.target[1]);
}

/** The ladder steps above an exercise, easiest first; at one step, the same movement pattern first. */
function above(e: Exercise): Exercise[] {
  const { family, step } = e.progression!;
  return EXERCISES.filter((x) => x.progression?.family === family && x.progression.step > step).sort(
    (a, b) => a.progression!.step - b.progression!.step || Number(a.pattern !== e.pattern) - Number(b.pattern !== e.pattern),
  );
}

/** Within reach of the person's experience: at most one level above it, as with every suggestion. */
const inReach = (x: Exercise, ctx: Ctx) => levelRank(x.level) - levelRank(ctx.level) < 2;

/**
 * The next step this person can do: their equipment, nothing their limitations rule out, within reach of
 * their level, not already in the session.
 */
export function nextStep(e: Exercise, kit: Kit, ctx: Ctx, taken: ReadonlySet<string> = new Set()): Exercise | undefined {
  if (!e.progression) return undefined;
  return above(e).find((x) => canDo(x, kit) && !avoidedBy(x, ctx.limitations) && inReach(x, ctx) && !taken.has(x.id));
}

export type Climb = {
  /** The exercise to do today. */
  exercise: Exercise;
  /** The step it moved up from, when it moved today. */
  from: Exercise | null;
  /** One line for the exercise card, or null when there's nothing to say. */
  note: string | null;
};

/** "a pull-up bar", "dip bars": how the equipment reads inside a sentence. */
const SINGULAR: ReadonlySet<Equipment> = new Set(["pullup_bar", "vest", "bench", "barbell", "kettlebell", "machine", "cable", "dumbbell"]);
const equipmentLabel = (q: Equipment) => {
  const label = ((EQUIPMENT_LABEL as Partial<Record<Equipment, string>>)[q] ?? q).toLowerCase();
  return SINGULAR.has(q) ? `a ${label}` : label;
};

/**
 * Where on its ladder an exercise should be today. Each step the person has cleared hands over to the next
 * one they can do. When they've cleared a step and there's no next one for them, the note says why (a
 * move above their experience, the equipment it needs, or the top of the ladder) and how to keep it hard
 * meanwhile. A bodyweight exercise that isn't on a ladder gets the same "keep it hard" line at the top.
 */
export function climb(e: Exercise, kit: Kit, ctx: Ctx, taken: ReadonlySet<string> = new Set()): Climb {
  let cur = e;
  let from: Exercise | null = null;
  for (let next = cleared(cur, ctx) ? nextStep(cur, kit, ctx, taken) : undefined; next; next = cleared(cur, ctx) ? nextStep(cur, kit, ctx, taken) : undefined) {
    from = cur;
    cur = next;
  }
  // Said once: the first time the new step comes up.
  if (from && !ctx.history.has(historyKey(cur.name))) {
    return { exercise: cur, from, note: `Moved up from ${from.name}: you reached the top of the range on every set. The reps start low again.` };
  }
  if (!atTop(cur, ctx)) return { exercise: cur, from, note: null };
  const keepHard =
    cur.measure === "time"
      ? "hold it a little past the range, or make the position harder, to keep it challenging"
      : "lower slowly (3 seconds) or pause at the hardest point to keep it challenging";
  if (!cur.progression) return { exercise: cur, from, note: `You're at the top of the range: ${keepHard}.` };
  const doable = above(cur).filter((x) => !avoidedBy(x, ctx.limitations));
  // Held back only because it's already in today's session: nothing to explain.
  if (doable.some((x) => canDo(x, kit) && inReach(x, ctx))) return { exercise: cur, from, note: null };
  const needs = (x: Exercise) => x.equipment.filter((q) => !kit.includes(q)).map(equipmentLabel).join(" and ");
  const blocked = doable.find((x) => !canDo(x, kit) && inReach(x, ctx));
  if (blocked) return { exercise: cur, from, note: `Next step is ${blocked.name}, which needs ${needs(blocked)}. Until then, ${keepHard}.` };
  const beyond = doable[0];
  if (beyond) {
    const kitToo = canDo(beyond, kit) ? "" : ` and needs ${needs(beyond)}`;
    return {
      exercise: cur,
      from,
      note: `Next step is ${beyond.name}, an ${beyond.level} move${kitToo}. When you're ready for it, change your experience in Change setup. Until then, ${keepHard}.`,
    };
  }
  return { exercise: cur, from, note: `You're at the top of this ladder for now: ${keepHard}.` };
}
