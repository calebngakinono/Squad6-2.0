import { athleteRecapSchema, squadRecapSchema } from "@squad-six/shared";
import { supabase } from "@/lib/supabase";
import type { Recap } from "./view";

// A season is added up by the server (season_recap, squad_season_recap). The app only reads it.

/** Mine, or my current squad's: null without one. `season`: its id, "this_season" or "last_season". */
export async function loadRecap(kind: Recap["kind"], season: string): Promise<Recap | null> {
  if (kind === "athlete") {
    const { data, error } = await supabase.rpc("season_recap", { period: season });
    if (error) throw error;
    return { kind, ...athleteRecapSchema.parse(data[0]) };
  }
  const { data, error } = await supabase.rpc("squad_season_recap", { period: season });
  if (error?.message.includes("no_squad")) return null;
  if (error) throw error;
  return { kind, ...squadRecapSchema.parse(data[0]) };
}

/** Whose season it is, and since when there can be one. */
export type Owner = { id: string; name: string | null; since: string };

export async function loadMySquad(userId: string): Promise<Owner | null> {
  const { data, error } = await supabase.from("squad_members").select("squads(id, name, created_at)").eq("user_id", userId).is("left_at", null).maybeSingle();
  if (error) throw error;
  return data?.squads ? { id: data.squads.id, name: data.squads.name, since: data.squads.created_at } : null;
}
