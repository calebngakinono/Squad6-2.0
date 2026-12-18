import { progressSchema, type Progress } from "@squad-six/shared";
import { supabase } from "@/lib/supabase";

/**
 * My own progress for a competition period (default: this season): points, workouts, lifetime points, goal
 * streak and the last 12 weeks (squad or no squad). Uses my_progress_in (four seasons, 2026-12-17).
 */
export async function loadMyProgress(period = "this_season"): Promise<Progress | null> {
  const { data, error } = await supabase.rpc("my_progress_in", { period });
  if (error) throw error;
  const row = data?.[0];
  if (!row) return null;
  const parsed = progressSchema.safeParse({
    ...row,
    season_points: row.period_points,
    season_workouts: row.period_workouts,
  });
  return parsed.success ? parsed.data : null;
}
