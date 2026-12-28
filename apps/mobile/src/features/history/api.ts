import { myWorkoutSchema, squadActivityRowSchema, type MyWorkout, type Period, type SquadActivityRow } from "@squad-six/shared";
import { supabase } from "@/lib/supabase";

const FINISHED = ["submitted", "accepted", "needs_review", "rejected", "expired"];

/** A workout with the server's scoring outcome when there is one, and how far it went. */
const finished = () =>
  supabase
    .from("workout_sessions")
    .select(
      "id, activity, state, started_at, ended_at, active_seconds, local_date, origin, activity_name, workout_scores!workout_scores_session_id_fkey(status, total, categories, verification, detail), workout_metrics(metric, value, source)",
    )
    .eq("workout_metrics.metric", "distance_m");

const readWorkouts = (rows: unknown[]): MyWorkout[] =>
  rows.flatMap((row) => {
    const parsed = myWorkoutSchema.safeParse(row);
    return parsed.success ? [parsed.data] : [];
  });

/** My latest finished workouts, newest first. */
export async function loadMyWorkouts(limit: number): Promise<MyWorkout[]> {
  const { data, error } = await finished().in("state", FINISHED).order("started_at", { ascending: false }).limit(limit);
  if (error) throw error;
  return readWorkouts(data);
}

/** All my finished workouts of a season, newest first. */
export async function loadWorkoutsIn(period: Period): Promise<MyWorkout[]> {
  const { data, error } = await finished().in("state", FINISHED).gte("local_date", period.startsOn).lte("local_date", period.endsOn).order("started_at", { ascending: false });
  if (error) throw error;
  return readWorkouts(data);
}

/** The day of my very first finished workout. */
export async function loadFirstWorkoutDate(): Promise<string | null> {
  const { data, error } = await supabase.from("workout_sessions").select("local_date").in("state", FINISHED).order("local_date").limit(1).maybeSingle();
  if (error) throw error;
  return data?.local_date ?? null;
}

/** One of my workouts (row-level security returns nothing for anyone else's). */
export async function loadMyWorkout(id: string): Promise<MyWorkout | null> {
  const { data, error } = await finished().eq("id", id).maybeSingle();
  if (error) throw error;
  const parsed = myWorkoutSchema.safeParse(data);
  return parsed.success ? parsed.data : null;
}

/** My workout that ended at this very moment. The server dates an achievement with the workout that reached it. */
export async function loadMyWorkoutOf(endedAt: string): Promise<MyWorkout | null> {
  const { data, error } = await finished().eq("ended_at", endedAt).limit(1);
  if (error) throw error;
  return readWorkouts(data)[0] ?? null;
}

/** What my squad did recently (summaries only). Empty when I am not in a squad. */
export async function loadSquadActivity(days = 14): Promise<SquadActivityRow[]> {
  const { data, error } = await supabase.rpc("squad_activity", { days, max_rows: 100 });
  if (error) throw error;
  return (data ?? []).flatMap((row) => {
    const parsed = squadActivityRowSchema.safeParse(row);
    return parsed.success ? [parsed.data] : [];
  });
}
