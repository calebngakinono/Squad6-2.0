import { supabase } from "@/lib/supabase";
import { addDays } from "./model";
import type { WeightEntry } from "./weight-trend";

// Body weight: one entry a day, typed by the person, private. The trend is the point, so the screen leads
// with a 7-day average; a single day moves with water and food and is never judged.

export type { WeightEntry } from "./weight-trend";

export async function loadWeights(today: string, days = 90): Promise<WeightEntry[]> {
  const { data, error } = await supabase
    .from("weight_entries")
    .select("local_date, weight_kg")
    .gte("local_date", addDays(today, -(days - 1)))
    .order("local_date", { ascending: true });
  if (error) throw error;
  return (data ?? []).map((r) => ({ local_date: r.local_date, weight_kg: Number(r.weight_kg) }));
}

export async function saveWeight(userId: string, day: string, kg: number): Promise<void> {
  const { error } = await supabase.from("weight_entries").upsert({ user_id: userId, local_date: day, weight_kg: Math.round(kg * 10) / 10 });
  if (error) throw error;
}

export async function deleteWeight(day: string): Promise<void> {
  const { error } = await supabase.from("weight_entries").delete().eq("local_date", day);
  if (error) throw error;
}
