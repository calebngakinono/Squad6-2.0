import { addDays, joinParts, monthOf, periodById, previousPeriod, seasonOf, type MyWorkout, type Period } from "@squad-six/shared";
import { trainedName, type PastWorkout } from "../strength/history";
import { formatDistance } from "../workout/result-format";
import { activityLabel } from "./view";

// The training log: every finished workout, season by season and month by month, and how one of them reads in a list.
// Pure, so it is unit-tested.

/** One season as it was read from the server: its workouts, newest first, and the points it earned. */
export type SeasonLog = { period: Period; workouts: readonly MyWorkout[]; points: number | null };

export type LogItem =
  | { kind: "season"; key: string; period: Period; workouts: number; points: number | null }
  | { kind: "month"; key: string; period: Period; workouts: number; minutes: number; days: string[] }
  /** Where points began: what follows is older and was never scored. */
  | { kind: "scoring"; key: string; from: string }
  | { kind: "workout"; key: string; workout: MyWorkout; newDay: boolean; last: boolean };

/** What a season earned. Null when it was over before points began: it wasn't worth 0, it was never counted. */
export const earnedIn = ({ period, points }: SeasonLog, scoringFrom: string | null) =>
  scoringFrom !== null && scoringFrom.slice(0, 10) <= period.endsOn ? points : null;

/** From this season back to the one of the first workout. */
export function seasonsSince(first: string | null, today: string): Period[] {
  const out = [seasonOf(today)];
  const stop = first === null ? today : seasonOf(first).startsOn;
  while (out[out.length - 1].startsOn > stop) out.push(previousPeriod(out[out.length - 1]));
  return out;
}

/** Finished and kept. One that was left running, or turned down in a review, is listed but doesn't count. */
export const isKept = (w: Pick<MyWorkout, "state">) => ["submitted", "accepted", "needs_review"].includes(w.state);

export const countIn = (season: SeasonLog) => season.workouts.filter(isKept).length;

/** The log as one list. The first season opens the screen itself, so it has no opening of its own. */
export function logItems(seasons: readonly SeasonLog[], scoringFrom: string | null): LogItem[] {
  const out: LogItem[] = [];
  const began = scoringFrom === null ? null : Date.parse(scoringFrom);
  let scored = false;
  let said = false;
  seasons.forEach((season, i) => {
    const { period, workouts } = season;
    if (i > 0) out.push({ kind: "season", key: period.id, period, workouts: countIn(season), points: earnedIn(season, scoringFrom) });
    const months = [...new Set(workouts.map((w) => w.local_date.slice(0, 7)))];
    for (const id of months) {
      const all = workouts.filter((w) => w.local_date.startsWith(id));
      const kept = all.filter(isKept);
      out.push({
        kind: "month",
        key: id,
        period: periodById(id),
        workouts: kept.length,
        minutes: Math.round(kept.reduce((sum, w) => sum + (w.active_seconds ?? 0), 0) / 60),
        days: [...new Set(kept.map((w) => w.local_date))],
      });
      all.forEach((workout, k) => {
        const before = began !== null && Date.parse(workout.started_at) < began;
        if (before && scored && !said) {
          out.push({ kind: "scoring", key: "scoring", from: scoringFrom! });
          said = true;
        }
        scored ||= !before;
        out.push({ kind: "workout", key: workout.id, workout, newDay: all[k - 1]?.local_date !== workout.local_date, last: k === all.length - 1 });
      });
    }
  });
  return out;
}

/** The days of a month in weeks from Monday, with nothing where the month before or after goes on. */
export function monthWeeks(month: Period): (string | null)[][] {
  const [y, m, d] = month.startsOn.split("-").map(Number);
  const lead = (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7;
  const weeks: (string | null)[][] = [];
  for (let day = addDays(month.startsOn, -lead); day <= month.endsOn; day = addDays(day, 7)) {
    weeks.push(Array.from({ length: 7 }, (_, i) => addDays(day, i)).map((iso) => (monthOf(iso).id === month.id ? iso : null)));
  }
  return weeks;
}

/** "53 min", "2 h 28 min". */
export function minutesText(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h === 0 ? `${m} min` : m === 0 ? `${h} h` : `${h} h ${m} min`;
}

/** How long a workout went on, as a figure and its word: "53 minutes", "2:28 hours". */
export function timeFact(seconds: number): { value: string; label: string; spoken?: string } {
  const one = (n: number, word: string) => ({ value: `${n}`, label: n === 1 ? word : `${word}s` });
  if (seconds < 60) return one(seconds, "second");
  const minutes = Math.round(seconds / 60);
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return one(m, "minute");
  if (m === 0) return one(h, "hour");
  const hours = one(h, "hour");
  const rest = one(m, "minute");
  return { value: `${h}:${String(m).padStart(2, "0")}`, label: "hours", spoken: `${hours.value} ${hours.label} ${rest.value} ${rest.label}` };
}

/** When a workout started: "Sunday, December 13 ∙ 9:10 AM", or "Sun, Dec 13 ∙ 9:10 AM" where there is less room. */
export function whenLine(iso: string, words: "long" | "short", now = new Date()): string {
  const at = new Date(iso);
  const year = at.getFullYear() === now.getFullYear() ? undefined : "numeric";
  return joinParts(at.toLocaleDateString("en-US", { weekday: words, month: words, day: "numeric", year }), at.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }));
}

/** What a workout is called in the log: what was trained in it if its sets say so, or the activity. */
export const workoutName = (w: Pick<MyWorkout, "activity" | "activity_name">, lifted?: PastWorkout): string =>
  (lifted && trainedName(lifted)) || activityLabel(w.activity, w.activity_name);

/** How far it went: by the phone's own GPS, or by what a health app recorded. Null when nothing measured it. */
export function distanceOf(w: Pick<MyWorkout, "workout_metrics">): number | null {
  const by = (sources: readonly string[]) => w.workout_metrics.find((m) => m.metric === "distance_m" && m.value > 0 && sources.includes(m.source));
  return (by(["gps"]) ?? by(["healthkit", "health_connect"]))?.value ?? null;
}

/** The line under its name: "Gym ∙ 53 min", "3.37 mi ∙ 34 min". */
export function workoutDetail(w: MyWorkout, { miles, lifted }: { miles: boolean; lifted?: PastWorkout }): string {
  const metres = distanceOf(w);
  const seconds = w.active_seconds ?? 0;
  const line = joinParts(
    lifted && trainedName(lifted) && activityLabel(w.activity, w.activity_name),
    metres !== null && formatDistance(metres, miles),
    seconds < 60 ? `${seconds}s` : minutesText(Math.round(seconds / 60)),
    w.origin === "imported" && "Imported",
  );
  // A number and its unit stay on one line.
  return line.replace(/(\d) (?=[a-z])/g, "$1\u00a0");
}
