import type { PastWorkout } from "./history";
import { isDone, type PlanItem, type PlanSet } from "./plan";
import { historyKey } from "./templates";
import { formatSeconds, fromKg, trim, type WeightUnit } from "./units";

// Personal bests per exercise, from the person's own logged sets (manual entries; see
// docs/data-integrity.md: they are labelled as entered by the person and never used for points).
// "Best" means best of every set the person ever logged (store.ts reads them all). Pure, so it is unit-tested.

export type Best = {
  /** Heaviest weight lifted for at least one rep. */
  weightKg: number | null;
  /** Best estimated one-rep max (Epley), from sets of 1–12 reps. */
  e1rmKg: number | null;
  /** Most reps in one set, for exercises done without weight. */
  reps: number | null;
  /** Longest hold, for timed exercises. */
  seconds: number | null;
  /** When the person last did it. */
  at: number;
  sessions: number;
};

export type RecordKind = "weight" | "e1rm" | "reps" | "time";

export type SetValues = { reps: number | null; seconds: number | null; weightKg: number | null };

/** Estimated one-rep max (Epley): weight × (1 + reps / 30), only for 1–12 reps, where it is reasonable. */
export function e1rm(weightKg: number | null, reps: number | null): number | null {
  if (weightKg == null || weightKg <= 0 || reps == null || reps < 1 || reps > 12) return null;
  return reps === 1 ? weightKg : weightKg * (1 + reps / 30);
}

const max = (a: number | null, b: number | null) => (a == null ? b : b == null ? a : Math.max(a, b));

function fold(best: Omit<Best, "at" | "sessions">, s: SetValues): Omit<Best, "at" | "sessions"> {
  const loaded = s.weightKg != null && s.weightKg > 0;
  return {
    weightKg: loaded && (s.reps ?? 0) >= 1 ? max(best.weightKg, s.weightKg) : best.weightKg,
    e1rmKg: max(best.e1rmKg, e1rm(s.weightKg, s.reps)),
    reps: !loaded && s.reps != null ? max(best.reps, s.reps) : best.reps,
    seconds: max(best.seconds, s.seconds),
  };
}

const EMPTY = { weightKg: null, e1rmKg: null, reps: null, seconds: null };

/** Best sets per exercise (by name, case-insensitive), leaving out one session (the one open now). */
export function bestsFrom(workouts: readonly PastWorkout[], excludeSessionId: string | null = null): Map<string, Best> {
  const out = new Map<string, Best>();
  for (const w of workouts) {
    if (w.sessionId === excludeSessionId) continue;
    for (const e of w.exercises) {
      const k = historyKey(e.name);
      const prev = out.get(k);
      const folded = e.sets.reduce(fold, prev ?? EMPTY);
      out.set(k, { ...folded, at: Math.max(prev?.at ?? 0, w.at), sessions: (prev?.sessions ?? 0) + 1 });
    }
  }
  return out;
}

/** What this set beats, if anything. Nothing on the first time an exercise is logged (no record to beat). */
export function recordKind(best: Best | undefined, s: SetValues): RecordKind | null {
  if (!best) return null;
  if (s.seconds != null) return best.seconds != null && s.seconds > best.seconds ? "time" : null;
  const loaded = s.weightKg != null && s.weightKg > 0;
  if (loaded) {
    if (best.weightKg != null && s.weightKg! > best.weightKg && (s.reps ?? 0) >= 1) return "weight";
    const est = e1rm(s.weightKg, s.reps);
    if (est != null && best.e1rmKg != null && est > best.e1rmKg + 1e-9) return "e1rm";
    return null;
  }
  return best.reps != null && s.reps != null && s.reps > best.reps ? "reps" : null;
}

/**
 * The done sets in this workout that set a new best, one per exercise: the last set that beat both the
 * history and the sets before it today. Only sets actually done count; planned numbers never do.
 */
export function sessionRecords(item: PlanItem, best: Best | undefined): Map<string, RecordKind> {
  const out = new Map<string, RecordKind>();
  if (!best) return out;
  let running: Best = best;
  let last: [string, RecordKind] | null = null;
  for (const s of item.sets as PlanSet[]) {
    if (!isDone(s)) continue;
    const kind = recordKind(running, s);
    if (kind) last = [s.id, kind];
    running = { ...running, ...fold(running, s) };
  }
  if (last) out.set(last[0], last[1]);
  return out;
}

/** The new bests each past workout set at the time, by session and then by exercise (historyKey). */
export function recordsBySession(workouts: readonly PastWorkout[]): Map<string, Map<string, RecordKind>> {
  const out = new Map<string, Map<string, RecordKind>>();
  const bests = new Map<string, Best>();
  for (const w of [...workouts].sort((a, b) => a.at - b.at)) {
    for (const e of w.exercises) {
      const k = historyKey(e.name);
      const before = bests.get(k);
      let running: Best = before ?? { ...EMPTY, at: w.at, sessions: 0 };
      for (const s of e.sets) {
        const kind = before ? recordKind(running, s) : null;
        if (kind) out.set(w.sessionId, (out.get(w.sessionId) ?? new Map<string, RecordKind>()).set(k, kind));
        running = { ...running, ...fold(running, s) };
      }
      bests.set(k, running);
    }
  }
  return out;
}

export const RECORD_LABEL: Record<RecordKind, string> = {
  weight: "Heaviest yet",
  e1rm: "Best set yet",
  reps: "Most reps yet",
  time: "Longest hold yet",
};

/** The person's sessions of one exercise, newest first (for the exercise screen). */
export function sessionsOf(workouts: readonly PastWorkout[], name: string, limit = 6): { at: number; sets: SetValues[] }[] {
  const k = historyKey(name);
  const out: { at: number; sets: SetValues[] }[] = [];
  for (const w of workouts) {
    const e = w.exercises.find((x) => historyKey(x.name) === k);
    if (e) out.push({ at: w.at, sets: e.sets });
    if (out.length >= limit) break;
  }
  return out;
}

/** The exercises done most recently, each once with its last sets, newest first. */
export function latelyDone(workouts: readonly PastWorkout[], limit: number, leaveOut: ReadonlySet<string> = new Set()): { name: string; at: number; sets: SetValues[] }[] {
  const seen = new Set([...leaveOut].map(historyKey));
  const out: { name: string; at: number; sets: SetValues[] }[] = [];
  for (const w of workouts) {
    for (const e of w.exercises) {
      if (out.length >= limit) return out;
      const k = historyKey(e.name);
      if (seen.has(k)) continue;
      seen.add(k);
      out.push({ name: e.name, at: w.at, sets: e.sets });
    }
  }
  return out;
}

/** Heavier is better, then more reps, then longer. */
const compare = (a: SetValues, b: SetValues) => (a.weightKg ?? 0) - (b.weightKg ?? 0) || (a.reps ?? 0) - (b.reps ?? 0) || (a.seconds ?? 0) - (b.seconds ?? 0);

/** The heaviest set of a session ("60 kg × 8"), or the most reps / longest hold without weight. */
export function topSet(sets: readonly SetValues[]): SetValues | null {
  return sets.length === 0 ? null : sets.reduce((top, s) => (compare(s, top) > 0 ? s : top));
}

export type PersonalBest = {
  name: string;
  /** The heaviest set, with the most reps at that weight; without weight the most reps or the longest hold. */
  set: SetValues;
  /** When it was first done, and in which workout. */
  at: number;
  sessionId: string;
  /** Whether it beat an earlier one, instead of being the first try. */
  beaten: boolean;
  /** The best set of the first workout with it. */
  first: { at: number; set: SetValues };
  sessions: number;
};

/** The best set of every exercise ever logged, the newest best first. */
export function personalBests(workouts: readonly PastWorkout[]): PersonalBest[] {
  const out = new Map<string, PersonalBest>();
  for (const w of [...workouts].sort((a, b) => a.at - b.at)) {
    for (const e of w.exercises) {
      const top = topSet(e.sets);
      if (!top) continue;
      const k = historyKey(e.name);
      const before = out.get(k);
      const better = !before || compare(top, before.set) > 0;
      out.set(k, {
        ...(better ? { set: top, at: w.at, sessionId: w.sessionId, beaten: !!before } : before),
        name: e.name,
        first: before?.first ?? { at: w.at, set: top },
        sessions: (before?.sessions ?? 0) + 1,
      });
    }
  }
  return [...out.values()].sort((a, b) => b.at - a.at);
}

/** How far an exercise has come since the first workout with it: "Up 45 lb since July". Null when that is the best still. */
export function gainLine(best: PersonalBest, unit: WeightUnit): string | null {
  const { set, first } = best;
  const weight = fromKg(set.weightKg ?? 0, unit) - fromKg(first.set.weightKg ?? 0, unit);
  const reps = (set.reps ?? 0) - (first.set.reps ?? 0);
  const seconds = (set.seconds ?? 0) - (first.set.seconds ?? 0);
  const by = weight > 0 ? `${trim(weight)} ${unit}` : weight < 0 ? null : reps > 0 ? `${reps} ${reps === 1 ? "rep" : "reps"}` : seconds > 0 ? formatSeconds(seconds) : null;
  if (!by) return null;
  const from = new Date(first.at);
  const year = from.getFullYear() === new Date(best.at).getFullYear() ? undefined : "numeric";
  return `Up ${by} since ${from.toLocaleDateString("en-US", { month: "long", year })}`;
}

/** Where each point goes in a chart this size: across by date, up by value, with a small change never drawn as a big one. */
export function plot(points: readonly ProgressPoint[], width: number, height: number): { x: number; y: number }[] {
  const values = points.map((p) => p.value);
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  const span = Math.max(hi - lo, hi * 0.12, 1);
  const floor = (hi + lo - span) / 2;
  const from = points[0]?.at ?? 0;
  const time = (points.at(-1)?.at ?? 0) - from;
  return points.map((p, i) => ({ x: (time > 0 ? (p.at - from) / time : i / Math.max(1, points.length - 1)) * width, y: height - ((p.value - floor) / span) * height }));
}

export type ProgressPoint = { at: number; value: number };
export type ProgressSeries = { kind: "e1rm" | "weight" | "reps" | "time"; points: ProgressPoint[] };

/**
 * One number per session, oldest first, for the progress chart: the best estimated 1-rep max for
 * weighted sets (the heaviest weight when every set was over 12 reps), the most reps without weight,
 * or the longest hold. Null with fewer than two sessions (nothing to compare yet).
 */
export function progressSeries(sessions: readonly { at: number; sets: SetValues[] }[], limit = 8): ProgressSeries | null {
  const recent = [...sessions].sort((a, b) => a.at - b.at).slice(-limit);
  if (recent.length < 2) return null;
  const all = recent.flatMap((s) => s.sets);
  const kind: ProgressSeries["kind"] = all.some((s) => s.seconds != null)
    ? "time"
    : all.some((s) => (s.weightKg ?? 0) > 0)
      ? all.some((s) => e1rm(s.weightKg, s.reps) != null)
        ? "e1rm"
        : "weight"
      : "reps";
  const value = (sets: SetValues[]) => {
    const pick = (f: (s: SetValues) => number | null) => Math.max(0, ...sets.map((s) => f(s) ?? 0));
    if (kind === "time") return pick((s) => s.seconds);
    if (kind === "reps") return pick((s) => s.reps);
    if (kind === "weight") return pick((s) => s.weightKg);
    return pick((s) => e1rm(s.weightKg, s.reps) ?? s.weightKg);
  };
  return { kind, points: recent.map((s) => ({ at: s.at, value: value(s.sets) })) };
}
