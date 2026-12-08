import type { GuidePlan, GuideTarget } from "./model";
import { totals } from "./model";
import type { Param } from "./templates";

// How plans read on screen. Kilometres or miles follow the phone's region; short track distances
// (intervals, pool lengths) stay in metres everywhere, as runners and swimmers say them.

const METRES_PER_MILE = 1609.344;

export function formatClock(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}` : `${m}:${String(r).padStart(2, "0")}`;
}

export function formatTime(seconds: number): string {
  if (seconds < 60) return `${seconds} s`;
  if (seconds % 60 === 0) return seconds >= 3600 && seconds % 3600 === 0 ? `${seconds / 3600} h` : `${seconds / 60} min`;
  return formatClock(seconds);
}

export function formatMeters(meters: number, miles: boolean): string {
  if (meters < 1000 && meters % 25 === 0) return `${meters} m`;
  return miles ? `${trim1(meters / METRES_PER_MILE)} mi` : `${trim1(meters / 1000)} km`;
}

const trim1 = (n: number) => {
  const r = Math.round(n * 10) / 10;
  return Number.isInteger(r) ? String(r) : r.toFixed(1);
};

export function formatTarget(t: GuideTarget, miles: boolean): string {
  return t.kind === "time" ? formatTime(t.seconds) : t.kind === "distance" ? formatMeters(t.meters, miles) : "Until you tap Next";
}

/** "35 min · 2.4 km · 13 steps": timed minutes plus planned distance, never a guessed pace. */
export function planSummary(plan: GuidePlan, miles: boolean): string {
  const t = totals(plan.steps);
  const parts = [
    t.seconds > 0 ? `${Math.round(t.seconds / 60)} min` : null,
    t.meters > 0 ? formatMeters(t.meters, miles) : null,
    `${plan.steps.length} ${plan.steps.length === 1 ? "step" : "steps"}`,
  ];
  return parts.filter(Boolean).join(" · ");
}

export function formatParam(p: Param, value: number, miles: boolean): string {
  switch (p.kind) {
    case "minutes":
      return value === 0 ? "None" : formatTime(Math.round(value * 60));
    case "seconds":
      return value === 0 ? "None" : formatTime(value);
    case "meters":
      return value === 0 ? "None" : `${value} m`;
    case "distance":
      return formatMeters(value, miles);
    case "count":
      return `${value}`;
    case "pace":
      return formatPaceGoal(value, miles);
  }
}

/** "5:30 /km" or "8:51 /mi", from seconds per kilometre. */
export function formatPaceGoal(secPerKm: number, miles: boolean): string {
  return `${formatClock(miles ? secPerKm * (METRES_PER_MILE / 1000) : secPerKm)} /${miles ? "mi" : "km"}`;
}

/** One stepper press. Long distances step by half a mile for people who use miles. */
export function stepParam(p: Param, value: number, dir: 1 | -1, miles: boolean): number {
  if (p.kind === "distance" && miles) {
    const mi = Math.round((value / METRES_PER_MILE) * 2) / 2 + dir * 0.5;
    return Math.min(p.max, Math.max(p.min, Math.round(mi * METRES_PER_MILE)));
  }
  if (p.kind === "pace" && miles) {
    // Whole steps of the shown unit, so "8:50 /mi" goes to "8:55 /mi", not to an odd number of seconds.
    const perMi = Math.round((value * (METRES_PER_MILE / 1000)) / p.step) * p.step + dir * p.step;
    return Math.min(p.max, Math.max(p.min, perMi / (METRES_PER_MILE / 1000)));
  }
  return Math.min(p.max, Math.max(p.min, Math.round((value + dir * p.step) * 100) / 100));
}
