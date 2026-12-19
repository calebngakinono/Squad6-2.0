import { foodRowSchema, labelResultSchema, nutritionAccessSchema, type NutritionAccess, offProductSchema, savedMealRowSchema, scanResultSchema, type FoodRow, type LabelResult, type MealItem, type OffProduct, type SavedMealRow, type ScanResult } from "@squad-six/shared";
import { preparePhoto, upload } from "@/features/photos/api";
import { getWebsiteUrl } from "@/lib/env";
import { supabase } from "@/lib/supabase";

// Talking to the outside for nutrition: the reference foods (our database, USDA data), Open Food Facts for
// barcodes, the website's food-scan endpoint for estimates, and saved meals. Everything that comes back
// is checked with the shared schemas before the app uses it.

/** Reference foods matching a search, best first. */
export async function searchFoods(q: string, max = 25): Promise<FoodRow[]> {
  const term = q.trim();
  if (term.length < 2) return [];
  const { data, error } = await supabase.rpc("search_foods", { q: term, max_rows: max });
  if (error) throw error;
  return (data ?? []).flatMap((d: unknown) => {
    const parsed = foodRowSchema.safeParse(d);
    return parsed.success ? [parsed.data] : [];
  });
}

/** The reference food for an estimate's lookup phrase, trying its plain name if that finds nothing. */
export async function matchFood(lookup: string, name: string): Promise<FoodRow | null> {
  const [first] = await searchFoods(lookup, 1);
  if (first) return first;
  const [second] = await searchFoods(name, 1);
  return second ?? null;
}

// Open Food Facts ---------------------------------------------------------------------------------

export type Barcode = { found: true; code: string; product: NonNullable<OffProduct["product"]> } | { found: false; code: string };

/**
 * A packaged product by barcode from Open Food Facts (crowd-sourced, ODbL; credited where shown). Their
 * rules ask apps to name themselves, and allow about 15 product reads a minute per user.
 */
export async function lookupBarcode(code: string): Promise<Barcode> {
  const clean = code.replace(/\D/g, "");
  if (clean.length < 8 || clean.length > 14) return { found: false, code: clean };
  const res = await fetch(
    `https://world.openfoodfacts.org/api/v2/product/${clean}?fields=product_name,brands,serving_size,serving_quantity,nutriments`,
    { headers: { "User-Agent": "SquadSix/1.0 (iOS app; nutrition logging)" } },
  );
  if (res.status === 404) return { found: false, code: clean };
  if (!res.ok) throw new Error("barcode_lookup_failed");
  const parsed = offProductSchema.safeParse(await res.json());
  if (!parsed.success || parsed.data.status !== 1 || !parsed.data.product) return { found: false, code: clean };
  return { found: true, code: clean, product: parsed.data.product };
}

// Food estimates ----------------------------------------------------------------------------------

export type ScanError = "scanning_off" | "scan_limit" | "nutrition_required" | "offline" | "unavailable" | "not_signed_in";
export type ScanAnswer = { ok: true; result: ScanResult; left: number | null } | { ok: false; error: ScanError };

type ScanBody = { kind: "photo"; image_base64: string; note?: string } | { kind: "text"; text: string } | { kind: "label"; image_base64: string };

/** Posts to the website's food-scan endpoint; the raw result, or why there isn't one. */
async function postScan(body: ScanBody): Promise<{ ok: true; result: unknown; left: number | null } | { ok: false; error: ScanError }> {
  const site = getWebsiteUrl();
  if (!site) return { ok: false, error: "scanning_off" };
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) return { ok: false, error: "not_signed_in" };
  let res: Response;
  try {
    res = await fetch(`${site}/api/food-scan`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify(body),
    });
  } catch {
    return { ok: false, error: "offline" };
  }
  if (res.status === 503) return { ok: false, error: "scanning_off" };
  if (res.status === 429) return { ok: false, error: "scan_limit" };
  if (res.status === 402) return { ok: false, error: "nutrition_required" };
  if (res.status === 401) return { ok: false, error: "not_signed_in" };
  if (!res.ok) return { ok: false, error: "unavailable" };
  const json = (await res.json().catch(() => null)) as { result?: unknown; left?: unknown } | null;
  return { ok: true, result: json?.result, left: typeof json?.left === "number" ? json.left : null };
}

/** Sends a photo (base64 JPEG) or a description to the website for an estimate. */
export async function requestScan(body: Exclude<ScanBody, { kind: "label" }>): Promise<ScanAnswer> {
  const answer = await postScan(body);
  if (!answer.ok) return answer;
  const result = scanResultSchema.safeParse(answer.result);
  if (!result.success) return { ok: false, error: "unavailable" };
  return { ok: true, result: result.data, left: answer.left };
}

/** Reads a nutrition label from a photo (base64 JPEG): the printed values, for the person to check. */
export async function requestLabel(image_base64: string): Promise<{ ok: true; result: LabelResult } | { ok: false; error: ScanError }> {
  const answer = await postScan({ kind: "label", image_base64 });
  if (!answer.ok) return answer;
  const result = labelResultSchema.safeParse(answer.result);
  if (!result.success) return { ok: false, error: "unavailable" };
  return { ok: true, result: result.data };
}

export const SCAN_ERROR_TEXT: Record<ScanError, string> = {
  scanning_off: "Photo reading isn't switched on yet. Add the foods yourself: search, barcode or type them in.",
  scan_limit: "That's today's limit for estimates. Search or type it in for now.",
  nutrition_required: "Photo estimates come with Squad Six Nutrition. Search, barcode and typed entries are always free.",
  offline: "No connection. Try again when you're back online.",
  unavailable: "Couldn't get an estimate right now. Try again, or log it another way.",
  not_signed_in: "Sign in again to get estimates.",
};

// Saved meals -------------------------------------------------------------------------------------

export async function loadSavedMeals(): Promise<SavedMealRow[]> {
  const { data, error } = await supabase
    .from("saved_meals")
    .select("id, name, items, use_count, last_used_at")
    .order("last_used_at", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false })
    .limit(50);
  if (error) throw error;
  return (data ?? []).flatMap((d) => {
    const parsed = savedMealRowSchema.safeParse(d);
    return parsed.success ? [parsed.data] : [];
  });
}

export async function saveMealForLater(userId: string, name: string, items: MealItem[]): Promise<void> {
  const { error } = await supabase.from("saved_meals").insert({ user_id: userId, name: name.slice(0, 80), items });
  if (error) throw error;
}

export async function markSavedMealUsed(m: SavedMealRow): Promise<void> {
  await supabase.from("saved_meals").update({ use_count: m.use_count + 1, last_used_at: new Date().toISOString() }).eq("id", m.id);
}

export async function deleteSavedMeal(id: string): Promise<void> {
  const { error } = await supabase.from("saved_meals").delete().eq("id", id);
  if (error) throw error;
}

// Meal photos ---------------------------------------------------------------------------------------

/** Uploads a meal's photo (shrunk, location removed) to my private folder; returns its path. */
export async function uploadMealPhoto(userId: string, uri: string): Promise<string> {
  const photo = await preparePhoto(uri, "meal-photos");
  return upload("meal-photos", userId, photo);
}

// Squad Six Nutrition --------------------------------------------------------------------------------

/** Whether the subscription is on sale, whether I have it, and today's photo estimates (nutrition_access()). */
export async function loadNutritionAccess(): Promise<NutritionAccess | null> {
  const { data, error } = await supabase.rpc("nutrition_access");
  if (error) return null;
  const parsed = nutritionAccessSchema.safeParse(data);
  return parsed.success ? parsed.data : null;
}
