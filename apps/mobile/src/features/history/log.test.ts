import { periodById, seasonOf, type MyWorkout } from "@squad-six/shared";
import { describe, expect, it } from "vitest";
import type { PastWorkout } from "../strength/history";
import { earnedIn, logItems, monthWeeks, seasonsSince, timeFact, workoutDetail, workoutName } from "./log";

const workout = (id: string, local_date: string, over: Partial<MyWorkout> = {}): MyWorkout => ({
  id,
  activity: "strength",
  state: "accepted",
  started_at: `${local_date}T17:30:00Z`,
  ended_at: `${local_date}T18:24:00Z`,
  active_seconds: 3180,
  local_date,
  activity_name: null,
  origin: "live",
  workout_metrics: [],
  workout_scores: { status: "accepted", total: 240, categories: ["heart_rate"] },
  ...over,
});
const lifted = (...names: string[]): PastWorkout => ({ sessionId: "s", at: 0, exercises: names.map((name) => ({ name, sets: [{ reps: 8, seconds: null, weightKg: 40 }] })) });

describe("the seasons to look back through", () => {
  it("run from this one to the one of the first workout, newest first", () => {
    expect(seasonsSince("2026-03-21", "2026-12-25").map((p) => p.name)).toEqual(["Winter 2027", "Fall 2026", "Summer 2026", "Spring 2026"]);
  });

  it("are this one alone for someone new", () => {
    expect(seasonsSince(null, "2026-12-25").map((p) => p.id)).toEqual(["2027-winter"]);
    // A first workout dated after this phone's today (another time zone).
    expect(seasonsSince("2027-03-01", "2027-02-28").map((p) => p.id)).toEqual(["2027-winter"]);
  });
});

describe("the log", () => {
  const winter = seasonOf("2026-12-25");
  const fall = periodById("2026-fall");
  const kinds = (items: ReturnType<typeof logItems>) => items.map((i) => (i.kind === "workout" ? i.workout.id : i.kind === "month" || i.kind === "season" ? i.period.name : i.kind));

  it("is one month after the other, with a season's opening before its latest month", () => {
    const items = logItems(
      [
        { period: winter, points: 480, workouts: [workout("c", "2027-01-04"), workout("b", "2026-12-23"), workout("a", "2026-12-21")] },
        { period: fall, points: 210, workouts: [workout("z", "2026-11-02")] },
      ],
      "2026-09-01T06:00:00Z",
    );
    // This season opens the screen itself.
    expect(kinds(items)).toEqual(["January 2027", "c", "December 2026", "b", "a", "Fall 2026", "November 2026", "z"]);
    expect(items[2]).toMatchObject({ kind: "month", workouts: 2, minutes: 106, days: ["2026-12-23", "2026-12-21"] });
    expect(items[5]).toMatchObject({ kind: "season", workouts: 1, points: 210 });
  });

  it("doesn't say a season was worth nothing when there were no points yet", () => {
    const season = { period: fall, points: 0, workouts: [] };
    expect(earnedIn(season, "2026-12-01T07:00:00Z")).toBeNull();
    expect(earnedIn(season, null)).toBeNull();
    // They began in the middle of it.
    expect(earnedIn(season, "2026-11-20T07:00:00Z")).toBe(0);
  });

  it("writes a date once for two workouts on one day, and closes each month without a line", () => {
    const items = logItems([{ period: winter, points: 0, workouts: [workout("b", "2026-12-23"), workout("a", "2026-12-23"), workout("0", "2026-12-20")] }], null);
    expect(items.filter((i) => i.kind === "workout").map((i) => [i.workout.id, i.newDay, i.last])).toEqual([["b", true, false], ["a", false, false], ["0", true, true]]);
  });

  it("leaves a workout that ran out or was turned down out of the count, but not out of the list", () => {
    const items = logItems([{ period: winter, points: 0, workouts: [workout("b", "2026-12-23"), workout("a", "2026-12-02", { state: "expired", active_seconds: 40000 })] }], null);
    expect(items[0]).toMatchObject({ workouts: 1, minutes: 53, days: ["2026-12-23"] });
    expect(kinds(items)).toEqual(["December 2026", "b", "a"]);
  });

  it("marks once where points began", () => {
    const before = { workout_scores: null };
    const items = logItems(
      [
        { period: winter, points: 240, workouts: [workout("b", "2026-12-03"), workout("a", "2026-12-01", before)] },
        { period: fall, points: 0, workouts: [workout("z", "2026-11-02", before)] },
      ],
      "2026-12-02T07:00:00Z",
    );
    expect(kinds(items)).toEqual(["December 2026", "b", "scoring", "a", "Fall 2026", "November 2026", "z"]);
    // Nobody needs the line when none of theirs was scored, or all were.
    expect(kinds(logItems([{ period: fall, points: 0, workouts: [workout("z", "2026-11-02", before)] }], "2026-12-02T07:00:00Z"))).not.toContain("scoring");
    expect(kinds(logItems([{ period: winter, points: 0, workouts: [workout("b", "2026-12-03")] }], "2026-12-02T07:00:00Z"))).not.toContain("scoring");
  });
});

describe("a month's days", () => {
  it("stand in weeks from Monday", () => {
    const weeks = monthWeeks(periodById("2026-12"));
    expect(weeks).toHaveLength(5);
    expect(weeks[0]).toEqual([null, "2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04", "2026-12-05", "2026-12-06"]);
    expect(weeks[4]).toEqual(["2026-12-28", "2026-12-29", "2026-12-30", "2026-12-31", null, null, null]);
    expect(monthWeeks(periodById("2027-02"))).toHaveLength(4);
    expect(monthWeeks(periodById("2026-08"))).toHaveLength(6);
  });
});

describe("one workout in the log", () => {
  const detail = (...args: Parameters<typeof workoutDetail>) => workoutDetail(...args).replaceAll("\u00a0", " ");

  it("is named after what was trained, or what it was", () => {
    expect(workoutName(workout("a", "2026-12-23"), lifted("Back squat", "Bench press"))).toBe("Full body");
    expect(workoutName(workout("a", "2026-12-23"))).toBe("Gym");
    expect(workoutName(workout("a", "2026-12-23", { activity: "other", activity_name: "Basketball", origin: "imported" }))).toBe("Basketball");
    expect(workoutName(workout("a", "2026-12-23", { activity: "run" }))).toBe("Run");
  });

  it("says how far and how long, and where it came from", () => {
    const run = { activity: "run", active_seconds: 2040, workout_metrics: [{ metric: "distance_m", value: 5420, source: "healthkit" }] };
    expect(detail(workout("a", "2026-12-13", run), { miles: true })).toBe("3.37 mi ∙ 34 min");
    expect(detail(workout("a", "2026-12-13", run), { miles: false })).toBe("5.42 km ∙ 34 min");
    expect(detail(workout("a", "2026-12-13", { activity: "hike", active_seconds: 8880, origin: "imported" }), { miles: true })).toBe("2 h 28 min ∙ Imported");
    // GPS that found nothing is not a distance of zero.
    expect(detail(workout("a", "2026-12-13", { ...run, workout_metrics: [{ metric: "distance_m", value: 0, source: "gps" }] }), { miles: true })).toBe("34 min");
  });

  it("keeps a number and its unit on one line", () => {
    expect(workoutDetail(workout("a", "2026-12-23", { activity: "hike", active_seconds: 8880, origin: "imported" }), { miles: true })).toBe("2\u00a0h 28\u00a0min ∙ Imported");
  });

  it("says a named gym day was the gym, and what else it was", () => {
    expect(detail(workout("a", "2026-12-23"), { miles: true, lifted: lifted("Back squat", "Bench press") })).toBe("Gym ∙ 53 min");
    expect(detail(workout("a", "2026-12-23", { activity_name: "Calisthenics" }), { miles: true, lifted: lifted("Push-up", "Pull-up") })).toBe("Calisthenics ∙ 53 min");
    expect(detail(workout("a", "2026-12-23"), { miles: true })).toBe("53 min");
  });
});

describe("how long a workout went on", () => {
  it("is a figure and its word, and says hours and minutes aloud", () => {
    expect(timeFact(3180)).toEqual({ value: "53", label: "minutes" });
    expect(timeFact(60)).toEqual({ value: "1", label: "minute" });
    expect(timeFact(41)).toEqual({ value: "41", label: "seconds" });
    expect(timeFact(7200)).toEqual({ value: "2", label: "hours" });
    expect(timeFact(8880)).toEqual({ value: "2:28", label: "hours", spoken: "2 hours 28 minutes" });
    expect(timeFact(3660)).toEqual({ value: "1:01", label: "hours", spoken: "1 hour 1 minute" });
  });
});
