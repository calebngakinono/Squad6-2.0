import type { Activity } from "../machine";
import type { PlatformWorkout, Span } from "../evidence/match";
import { appBundle } from "@/lib/variant";

// Which Apple Health workouts Squad Six offers to add: recorded by another app (Ladder, Apple Fitness, a
// watch), not typed in by hand, at least 5 minutes, from the last 7 days, not already handled, and not at
// the same time as a workout the athlete already has. The server checks all of this again; the phone
// checks first so it never asks about something that can't be added. Pure, so it is unit-tested.

export const MIN_IMPORT_MS = 5 * 60 * 1000;
export const IMPORT_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;

/** A workout found in Apple Health that could be added to Squad Six. */
export type Candidate = PlatformWorkout & { squadActivity: Activity; title: string };

const BY_HK: Record<string, Activity> = {
  running: "run",
  walking: "walk",
  hiking: "hike",
  cycling: "cycle",
  handCycling: "cycle",
  swimming: "swim",
  traditionalStrengthTraining: "strength",
  functionalStrengthTraining: "strength",
  coreTraining: "strength",
  highIntensityIntervalTraining: "hiit",
  crossTraining: "hiit",
  mixedCardio: "hiit",
  jumpRope: "hiit",
  kickboxing: "hiit",
  boxing: "hiit",
  cardioDance: "hiit",
  yoga: "yoga",
  pilates: "yoga",
  flexibility: "yoga",
  mindAndBody: "yoga",
  barre: "yoga",
  elliptical: "indoor_cardio",
  rowing: "indoor_cardio",
  stairClimbing: "indoor_cardio",
  stairs: "indoor_cardio",
  stepTraining: "indoor_cardio",
};

const TITLES: Record<string, string> = {
  traditionalStrengthTraining: "Strength training",
  functionalStrengthTraining: "Functional strength training",
  highIntensityIntervalTraining: "HIIT",
  mixedCardio: "Mixed cardio",
  mindAndBody: "Mind and body",
};

/** Apple Health's activity name ("traditionalStrengthTraining") as a Squad Six activity. */
export const squadActivityFor = (hk: string | null): Activity => (hk && BY_HK[hk]) || "other";

/** "traditionalStrengthTraining" → "Strength training"; unknown names are split into words. */
export function activityTitle(hk: string | null): string {
  if (!hk) return "Workout";
  if (TITLES[hk]) return TITLES[hk];
  const words = hk.replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** At least half of the shorter of the two: the same rule the server uses. */
export function sameSession(a: Span, b: Span): boolean {
  const shared = Math.min(a.end, b.end) - Math.max(a.start, b.start);
  return shared > 0 && shared >= 0.5 * Math.min(a.end - a.start, b.end - b.start);
}

export function findCandidates(
  workouts: readonly PlatformWorkout[],
  opts: { handled: ReadonlySet<string>; mine: readonly Span[]; now: number; ownBundle?: string },
): Candidate[] {
  const own = (opts.ownBundle ?? appBundle()).toLowerCase();
  return workouts
    .filter(
      (w) =>
        !w.userEntered &&
        w.bundleId.toLowerCase() !== own &&
        w.end - w.start >= MIN_IMPORT_MS &&
        w.end > opts.now - IMPORT_WINDOW_MS &&
        w.end <= opts.now + 60_000 &&
        !opts.handled.has(w.id) &&
        !opts.mine.some((s) => sameSession(s, w)),
    )
    .map((w) => ({ ...w, squadActivity: squadActivityFor(w.activity), title: activityTitle(w.activity) }))
    .sort((a, b) => b.end - a.end);
}

/** "Ladder", "Apple Watch", else "Apple Health". */
export const sourceLabel = (c: Pick<PlatformWorkout, "sourceName" | "deviceName">) => c.sourceName || c.deviceName || "Apple Health";
