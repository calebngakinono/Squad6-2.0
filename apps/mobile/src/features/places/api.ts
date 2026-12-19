import {
  placeInputSchema,
  trainingPlaceSchema,
  workoutPlaceSchema,
  type PlaceInput,
  type TrainingEnvironment,
  type TrainingPlace,
  type WorkoutPlace,
} from "@squad-six/shared";
import { supabase } from "@/lib/supabase";

// Training places: name and kind on the server (only I can read them); coordinates stay on this phone
// (./spots). Where a workout was is set through set_workout_place.

export async function loadPlaces(): Promise<TrainingPlace[]> {
  const { data, error } = await supabase.from("training_places").select("id, name, kind, location_check").order("created_at");
  if (error) throw error;
  return (data ?? []).flatMap((r) => {
    const p = trainingPlaceSchema.safeParse(r);
    return p.success ? [p.data] : [];
  });
}

export async function addPlace(input: PlaceInput): Promise<TrainingPlace> {
  const { data, error } = await supabase
    .from("training_places")
    .insert(placeInputSchema.parse(input))
    .select("id, name, kind, location_check")
    .single();
  if (error) throw error;
  return trainingPlaceSchema.parse(data);
}

export async function updatePlace(id: string, input: PlaceInput): Promise<void> {
  const { error } = await supabase.from("training_places").update(placeInputSchema.parse(input)).eq("id", id);
  if (error) throw error;
}

export async function removePlace(id: string): Promise<void> {
  const { error } = await supabase.from("training_places").delete().eq("id", id);
  if (error) throw error;
}

export async function loadEnvironment(userId: string): Promise<TrainingEnvironment | null> {
  const { data, error } = await supabase.from("profile_private").select("training_environment").eq("user_id", userId).single();
  if (error) throw error;
  return (data.training_environment as TrainingEnvironment | null) ?? null;
}

export async function saveEnvironment(userId: string, environment: TrainingEnvironment): Promise<void> {
  const { error } = await supabase.from("profile_private").update({ training_environment: environment }).eq("user_id", userId);
  if (error) throw error;
}

/** Where one of my workouts was (null place clears it). locationChecked only counts right after it starts. */
export async function setWorkoutPlace(sessionId: string, placeId: string | null, locationChecked = false): Promise<void> {
  // The function takes null for "nowhere"; the generated types don't say so.
  const { error } = await supabase.rpc("set_workout_place", { session: sessionId, place: placeId as string, location_checked: locationChecked });
  if (error) throw error;
}

export async function loadWorkoutPlace(sessionId: string): Promise<WorkoutPlace | null> {
  const { data, error } = await supabase
    .from("workout_places")
    .select("session_id, place_id, place_name, place_kind, location_checked")
    .eq("session_id", sessionId)
    .maybeSingle();
  if (error) throw error;
  const p = workoutPlaceSchema.safeParse(data);
  return p.success ? p.data : null;
}

/** A plain message for a refused change. */
export function placeErrorMessage(e: unknown): string {
  const message = e instanceof Error ? e.message : typeof e === "object" && e && "message" in e ? String(e.message) : "";
  if (message.includes("too_many_places")) return "You can save up to five places. Remove one first.";
  if (message.includes("name_")) return "Give the place a name of up to 40 characters.";
  return "Couldn't save that. Check your connection and try again.";
}
