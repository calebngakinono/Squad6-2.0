import { athleteRecapSchema, squadRecapSchema, type AthleteRecap, type SquadRecap } from "@squad-six/shared";
import { supabase } from "@/lib/supabase";

// Season recaps are added up by the server (season_recap, squad_season_recap); the app only reads them.
// period: "this_season", "last_season" or a season id ("2026-fall").

export async function loadAthleteRecap(period: string): Promise<AthleteRecap | null> {
  const { data, error } = await supabase.rpc("season_recap", { period });
  if (error) throw error;
  const parsed = athleteRecapSchema.safeParse(data?.[0]);
  return parsed.success ? parsed.data : null;
}

/** My current squad's recap; null without a squad. */
export async function loadSquadRecap(period: string): Promise<SquadRecap | null> {
  const { data, error } = await supabase.rpc("squad_season_recap", { period });
  if (error) {
    if (error.message.includes("no_squad")) return null;
    throw error;
  }
  const parsed = squadRecapSchema.safeParse(data?.[0]);
  return parsed.success ? parsed.data : null;
}
