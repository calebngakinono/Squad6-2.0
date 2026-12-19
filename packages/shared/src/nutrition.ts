import { z } from "zod";

// Nutrition: the food diary, targets, saved meals and the outside data the app reads (a photo or
// description estimate from our scan function, a product from Open Food Facts). The limits mirror the
// checks in supabase/migrations/*_nutrition.sql, so a payload that passes here is one save_meal accepts.
// Every item says where its numbers came from and whether they are an estimate (docs/data-integrity.md).

export const NUTRITION_GOALS = ["build_muscle", "lose_fat", "maintain", "consistency"] as const;
export const MEAL_SLOTS = ["breakfast", "lunch", "dinner", "snack"] as const;
export const ITEM_SOURCES = ["usda", "open_food_facts", "estimate", "label", "manual"] as const;
export const LOG_METHODS = ["photo", "barcode", "search", "describe", "manual", "saved"] as const;
export const CONFIDENCE = ["high", "medium", "low"] as const;
export const ACTIVITY_LEVELS = ["light", "moderate", "active", "very_active"] as const;
/** Targets the app suggests or accepts, in kcal a day. Never an extreme deficit or surplus. */
export const CALORIE_LIMITS = { min: 1200, max: 5000 } as const;
export const MEAL_ITEMS_MAX = 30;

export type NutritionGoal = (typeof NUTRITION_GOALS)[number];
export type MealSlot = (typeof MEAL_SLOTS)[number];
export type ItemSource = (typeof ITEM_SOURCES)[number];
export type LogMethod = (typeof LOG_METHODS)[number];
export type Confidence = (typeof CONFIDENCE)[number];
export type ActivityLevel = (typeof ACTIVITY_LEVELS)[number];

const tenth = (max: number) => z.number().min(0).max(max).finite();

export const mealItemSchema = z.object({
  name: z.string().trim().min(1).max(80),
  amount: z.string().trim().max(40).nullable(),
  grams: z.number().positive().max(5000).finite().nullable(),
  kcal: tenth(5000),
  protein_g: tenth(500),
  carbs_g: tenth(800),
  fat_g: tenth(500),
  source: z.enum(ITEM_SOURCES),
  source_ref: z.string().max(80).nullable(),
  confidence: z.enum(CONFIDENCE).nullable(),
  estimated: z.boolean(),
});
export type MealItem = z.infer<typeof mealItemSchema>;

/** What save_meal takes. */
export const mealPayloadSchema = z.object({
  client_meal_id: z.uuid(),
  eaten_at: z.iso.datetime({ offset: true }),
  local_date: z.iso.date(),
  slot: z.enum(MEAL_SLOTS),
  title: z.string().trim().min(1).max(80),
  method: z.enum(LOG_METHODS),
  photo_path: z.string().max(200).nullable(),
  note: z.string().max(280).nullable(),
  items: z.array(mealItemSchema).min(1).max(MEAL_ITEMS_MAX),
});
export type MealPayload = z.infer<typeof mealPayloadSchema>;

const num = z.coerce.number().finite();

/** A meal as read back (public.meals with its items). */
export const mealRowSchema = z.object({
  id: z.uuid(),
  client_meal_id: z.uuid(),
  eaten_at: z.string(),
  local_date: z.string(),
  slot: z.enum(MEAL_SLOTS),
  title: z.string(),
  method: z.enum(LOG_METHODS),
  photo_path: z.string().nullable(),
  note: z.string().nullable(),
  kcal: num,
  protein_g: num,
  carbs_g: num,
  fat_g: num,
  estimated: z.boolean(),
  created_at: z.string(),
  meal_items: z.array(
    mealItemSchema.extend({ position: z.number().int(), kcal: num, protein_g: num, carbs_g: num, fat_g: num, grams: num.nullable() }),
  ),
});
export type MealRow = z.infer<typeof mealRowSchema>;

export const nutritionGoalsSchema = z.object({
  goal: z.enum(NUTRITION_GOALS),
  calories: z.int().min(CALORIE_LIMITS.min).max(CALORIE_LIMITS.max),
  protein_g: z.int().min(0).max(400),
  carbs_g: z.int().min(0).max(800),
  fat_g: z.int().min(0).max(300),
  method: z.enum(["suggested", "custom"]),
  sex: z.enum(["female", "male"]).nullable(),
  birth_year: z.int().min(1900).max(2020).nullable(),
  height_cm: z.coerce.number().min(100).max(250).nullable(),
  weight_kg: z.coerce.number().min(30).max(300).nullable(),
  activity: z.enum(ACTIVITY_LEVELS).nullable(),
  /** Optional daily water target in ml (shown only when water tracking is on). */
  water_ml: z.int().min(500).max(6000).nullable().default(null),
});
export type NutritionGoals = z.infer<typeof nutritionGoalsSchema>;

/** A reference food (public.foods), per 100 g, with common portions. */
export const foodRowSchema = z.object({
  id: z.coerce.number().int(),
  source: z.enum(["usda_foundation", "usda_sr_legacy", "usda_fndds"]),
  source_id: z.string(),
  name: z.string(),
  category: z.string().nullable(),
  kcal_100g: num,
  protein_100g: num,
  carbs_100g: num,
  fat_100g: num,
  fiber_100g: num.nullable(),
  portions: z.array(z.object({ label: z.string().max(120), grams: z.number().positive().max(5000) })).max(12).catch([]),
});
export type FoodRow = z.infer<typeof foodRowSchema>;

export const savedMealRowSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  items: z.array(mealItemSchema).min(1).max(MEAL_ITEMS_MAX),
  use_count: z.number().int(),
  last_used_at: z.string().nullable(),
});
export type SavedMealRow = z.infer<typeof savedMealRowSchema>;

// The scan function (supabase/functions/food-scan) --------------------------------------------------

/** One food the photo or description seems to show, with the portion guessed in grams. */
export const scanFoodSchema = z.object({
  name: z.string().trim().min(1).max(80),
  /** A short search phrase for the reference foods ("rice, white, cooked"). */
  lookup: z.string().trim().min(1).max(80),
  grams: z.number().positive().max(3000).finite(),
  amount: z.string().trim().max(40).nullable(),
  confidence: z.enum(CONFIDENCE),
});

export const scanResultSchema = z.discriminatedUnion("status", [
  z.object({
    status: z.literal("ok"),
    title: z.string().trim().min(1).max(80),
    foods: z.array(scanFoodSchema).min(1).max(12),
    /** Things the photo can't show that change the numbers ("Cooked in oil or butter?"). */
    questions: z.array(z.string().trim().min(1).max(120)).max(3),
  }),
  z.object({ status: z.literal("no_food"), message: z.string().max(200) }),
  z.object({ status: z.literal("unclear"), message: z.string().max(200) }),
]);
export type ScanResult = z.infer<typeof scanResultSchema>;
export type ScanFood = z.infer<typeof scanFoodSchema>;

/** Values read off a nutrition label photo: for 100 g or for one serving, exactly as printed. */
export const labelValuesSchema = z.object({
  kcal: z.number().min(0).max(5000).finite(),
  protein_g: z.number().min(0).max(500).finite(),
  carbs_g: z.number().min(0).max(800).finite(),
  fat_g: z.number().min(0).max(500).finite(),
});
export const labelResultSchema = z.discriminatedUnion("status", [
  z.object({
    status: z.literal("ok"),
    name: z.string().trim().min(1).max(80),
    basis: z.enum(["100g", "serving"]),
    values: labelValuesSchema,
    /** The serving as printed ("1 bar (40 g)") and its weight when the label gives one. */
    serving_text: z.string().trim().max(40).nullable(),
    serving_grams: z.number().positive().max(2000).finite().nullable(),
  }),
  z.object({ status: z.literal("unclear"), message: z.string().max(200) }),
]);
export type LabelResult = z.infer<typeof labelResultSchema>;

// Open Food Facts (barcodes) ----------------------------------------------------------------------

const offNumber = z.preprocess((v) => (typeof v === "string" ? Number(v) : v), z.number().finite().nonnegative()).optional().catch(undefined);

/** The parts of an Open Food Facts product response the app reads (https://world.openfoodfacts.org/api/v2/product/<code>). */
export const offProductSchema = z.object({
  status: z.number(),
  code: z.string().optional(),
  product: z
    .object({
      product_name: z.string().optional().catch(undefined),
      brands: z.string().optional().catch(undefined),
      serving_size: z.string().optional().catch(undefined),
      serving_quantity: offNumber,
      nutriments: z
        .object({
          "energy-kcal_100g": offNumber,
          proteins_100g: offNumber,
          carbohydrates_100g: offNumber,
          fat_100g: offNumber,
        })
        .partial()
        .catch({}),
    })
    .optional(),
});
export type OffProduct = z.infer<typeof offProductSchema>;

/** Fuel XP (my_fuel): personal, never competitive. One row per week with counted days. */
export const FUEL = { xpPerDay: 10, daysPerWeek: 5, minMeals: 2, minHoursApart: 2 } as const;
export const fuelWeekSchema = z.object({ week_start: z.string(), days: z.int().min(0).max(FUEL.daysPerWeek), xp: z.int().min(0) });
export type FuelWeek = z.infer<typeof fuelWeekSchema>;

// Squad Six Nutrition subscription (nutrition_access(), 2026-12-19) ---------------------------------------------

export const nutritionAccessSchema = z.object({
  subscriptions_live: z.boolean(),
  member: z.boolean(),
  expires_at: z.string().nullable(),
  will_renew: z.boolean().nullable(),
  daily_scans: z.number().int().nonnegative(),
  scans_left: z.number().int().nonnegative(),
  price_label: z.string().nullable(),
});
export type NutritionAccess = z.infer<typeof nutritionAccessSchema>;

/** One plain line about the subscription and today's photo estimates. Never offers a purchase that can't happen. */
export function nutritionAccessLine(a: NutritionAccess, formatDate: (iso: string) => string): string {
  const left = `${a.scans_left} of ${a.daily_scans} photo estimates left today.`;
  if (!a.subscriptions_live) return `Photo estimates are free for everyone for now. ${left}`;
  if (a.member) {
    const until = a.expires_at ? (a.will_renew ? ` Renews ${formatDate(a.expires_at)}.` : ` Ends ${formatDate(a.expires_at)}.`) : "";
    return `You have Squad Six Nutrition.${until} ${left}`;
  }
  const price = a.price_label ? ` (${a.price_label})` : "";
  return a.daily_scans > 0
    ? `${left} Squad Six Nutrition${price} adds more. Search, barcode and typed entries are always free.`
    : `Photo estimates come with Squad Six Nutrition${price}. Search, barcode and typed entries are always free.`;
}
