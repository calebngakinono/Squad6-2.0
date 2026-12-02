import { supabase } from "@/lib/supabase";
import { readServerPrefs, toPayload, type Prefs } from "./prefs";

// The account's copy of the strength preferences (public.strength_prefs, owner-only under RLS).

/** The saved copy, or null when there is none or it isn't valid. Throws when the server can't be reached. */
export async function fetchServerPrefs(userId: string): Promise<{ prefs: Prefs; at: number } | null> {
  const { data, error } = await supabase.from("strength_prefs").select("prefs, updated_at").eq("user_id", userId).maybeSingle();
  if (error) throw error;
  return readServerPrefs(data);
}

/** Saves the copy, stamped with when it changed on the phone. Throws on failure. */
export async function pushServerPrefs(userId: string, prefs: Prefs, at: number): Promise<void> {
  const { error } = await supabase
    .from("strength_prefs")
    .upsert({ user_id: userId, prefs: toPayload(prefs), updated_at: new Date(at).toISOString() }, { onConflict: "user_id" });
  if (error) throw error;
}
