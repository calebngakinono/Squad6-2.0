import { z } from "zod";

// Training places (v2 workstream 14). A place's name and kind are saved on the server (owner only); its
// coordinates stay on the phone. When a workout starts, the phone compares one location reading with the saved
// spot and tells the server only whether it matched. That is a claim by the phone, so it never earns points.

export const TRAINING_ENVIRONMENTS = ["gym", "home", "outdoors", "mixed"] as const;
export type TrainingEnvironment = (typeof TRAINING_ENVIRONMENTS)[number];
export const PLACE_KINDS = ["gym", "home", "outdoors"] as const;
export type PlaceKind = (typeof PLACE_KINDS)[number];
export const MAX_PLACES = 5;

export const ENVIRONMENT_LABELS: Record<TrainingEnvironment, string> = { gym: "A gym", home: "At home", outdoors: "Outdoors", mixed: "A mix" };
export const PLACE_KIND_LABELS: Record<PlaceKind, string> = { gym: "Gym", home: "Home gym", outdoors: "Outdoors" };

export const trainingPlaceSchema = z.object({
  id: z.string(),
  name: z.string(),
  kind: z.enum(PLACE_KINDS),
  location_check: z.boolean(),
});
export type TrainingPlace = z.infer<typeof trainingPlaceSchema>;

export const placeInputSchema = z.object({
  name: z.string().trim().min(1, "name_required").max(40, "name_too_long"),
  kind: z.enum(PLACE_KINDS),
  location_check: z.boolean(),
});
export type PlaceInput = z.infer<typeof placeInputSchema>;

export const workoutPlaceSchema = z.object({
  session_id: z.string(),
  place_id: z.string().nullable(),
  place_name: z.string(),
  place_kind: z.enum(PLACE_KINDS),
  location_checked: z.boolean(),
});
export type WorkoutPlace = z.infer<typeof workoutPlaceSchema>;

/** A saved spot or a reading: degrees, and how accurate the phone said it was (metres). */
export const savedSpotSchema = z.object({
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  accuracy: z.number().min(0).nullable(),
});
export type Spot = z.infer<typeof savedSpotSchema>;

/** Within this many metres of the saved spot counts as being there (a building and its car park). */
export const PLACE_RADIUS_M = 150;
/** A reading less accurate than this can't tell (e.g. "precise location" is off). */
export const MAX_READING_ACCURACY_M = 100;

/** Great-circle distance in metres. */
export function distanceMeters(a: Pick<Spot, "latitude" | "longitude">, b: Pick<Spot, "latitude" | "longitude">): number {
  const r = 6_371_000;
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.latitude - a.latitude);
  const dLon = rad(b.longitude - a.longitude);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.sin(dLon / 2) ** 2;
  return 2 * r * Math.asin(Math.min(1, Math.sqrt(h)));
}

export type PlaceCheck = { matched: true } | { matched: false; reason: "far" | "imprecise" | "simulated" };

/** Whether a reading is at a saved spot. A simulated (mock) location never matches. */
export function checkAtPlace(saved: Spot, reading: Spot & { mocked?: boolean }): PlaceCheck {
  if (reading.mocked) return { matched: false, reason: "simulated" };
  if (reading.accuracy === null || reading.accuracy > MAX_READING_ACCURACY_M) return { matched: false, reason: "imprecise" };
  return distanceMeters(saved, reading) <= PLACE_RADIUS_M ? { matched: true } : { matched: false, reason: "far" };
}

/** Of my places with the check on, the one a reading is at (nearest first), or null. */
export function placeAt<T extends { id: string }>(places: readonly (T & { spot: Spot })[], reading: Spot & { mocked?: boolean }): T | null {
  const hits = places
    .filter((p) => checkAtPlace(p.spot, reading).matched)
    .sort((a, b) => distanceMeters(a.spot, reading) - distanceMeters(b.spot, reading));
  return hits[0] ?? null;
}
