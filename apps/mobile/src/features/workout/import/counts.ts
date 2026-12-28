import type { ScoringRules } from "@squad-six/shared";
import type { Activity } from "../machine";

/** The heart rate a health app has for a workout: the share of it that is covered, and the average. */
export type Heart = { coverage: number; avg: number };

type Before = {
  /** Null when there is none. */
  heart: Heart | null;
  /** There has to be some, but Squad Six isn't allowed to read it. A notice says so. */
  hidden: boolean;
  /** Null when points weren't awarded yet when it started, undefined while that isn't known. */
  rules: ScoringRules | null | undefined;
  activity: Activity;
  seconds: number;
  lastWeek: boolean;
};

/**
 * What a workout from another app will count for, said before it is added. Everything about points comes from the server's own
 * rules, and the server decides again. Pure, so it is unit-tested.
 */
export function whatCounts({ heart, hidden, rules, activity, seconds, lastWeek }: Before): string {
  const week = `It counts for ${lastWeek ? "last" : "your"} week`;
  if (!rules) return `${week}.`;
  const minutes = rules.min_active_min[activity] ?? rules.min_active_min.default;
  if (seconds < minutes * 60) return `${week}. Workouts earn points from ${minutes} minutes.`;
  if (hidden) return `${week}, but can't earn points yet.`;
  if (!heart) return `${week}, but can't earn points: no heart rate came with it.`;
  if (heart.coverage < rules.categories.heart_rate.min_coverage) return `${week}, but can't earn points: your heart rate was recorded for only part of it.`;
  return `${week} and can earn points. Your heart rate averaged ${Math.round(heart.avg)} bpm.`;
}
