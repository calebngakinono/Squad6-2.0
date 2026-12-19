import { z } from "zod";

// Personal progress as my_progress() returns it. (Milestones moved to the server as achievements.) Everything here is
// a count of the person's own workouts or the server's points; nothing earns points.

export const progressSchema = z.object({
  season_points: z.number().int(),
  season_workouts: z.number().int(),
  counted_workouts: z.number().int(),
  all_time_workouts: z.number().int(),
  weekly_goal: z.number().int().nullable(),
  /** The last 12 weeks, oldest first; the last one is this week. */
  weeks: z.array(z.object({ week_start: z.string(), days: z.number().int() })),
  goal_streak: z.number().int(),
  best_streak: z.number().int(),
  /** The competition period these figures cover (four seasons, 2026-12-17), e.g. "Winter 2027". */
  period_name: z.string().default(""),
  /** Every point ever (never resets). */
  lifetime_points: z.number().int().default(0),
});
export type Progress = z.infer<typeof progressSchema>;

/** How many of the listed weeks reached the goal (the current, unfinished week only once it has). */
export function weeksReached(p: Pick<Progress, "weeks" | "weekly_goal">): number {
  if (p.weekly_goal === null) return 0;
  return p.weeks.filter((w) => w.days >= p.weekly_goal!).length;
}
