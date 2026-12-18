import { fuelWeekSchema, type FuelWeek } from "@squad-six/shared";
import { supabase } from "@/lib/supabase";

/** My Fuel weeks for a competition period, default this season (personal XP for logging food; never competitive). */
export async function loadFuel(period = "this_season"): Promise<FuelWeek[]> {
  const { data, error } = await supabase.rpc("my_fuel_in", { period });
  if (error) throw error;
  return (data ?? []).flatMap((d: unknown) => {
    const parsed = fuelWeekSchema.safeParse(d);
    return parsed.success ? [parsed.data] : [];
  });
}
