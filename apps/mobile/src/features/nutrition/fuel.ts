import { fuelWeekSchema, type FuelWeek } from "@squad-six/shared";
import { supabase } from "@/lib/supabase";

/** My Fuel weeks for a season (personal XP for logging food; never competitive). */
export async function loadFuel(season: number): Promise<FuelWeek[]> {
  const { data, error } = await supabase.rpc("my_fuel", { season });
  if (error) throw error;
  return (data ?? []).flatMap((d: unknown) => {
    const parsed = fuelWeekSchema.safeParse(d);
    return parsed.success ? [parsed.data] : [];
  });
}
