import { CALORIE_LIMITS, FUEL, type ActivityLevel, type FoodRow, type MealItem, type MealSlot, type NutritionGoal, type OffProduct, type ScanFood } from "@squad-six/shared";

// The arithmetic of the food diary, kept pure so it is unit-tested: scaling a food to a portion, a meal's
// and a day's totals, what is left of the targets, and the suggested targets. Nothing here invents a
// number: a portion of a reference food is that food's published values times the grams; an estimate is
// marked as one by whoever made the item.

export type Totals = { kcal: number; protein_g: number; carbs_g: number; fat_g: number };
export const ZERO: Totals = { kcal: 0, protein_g: 0, carbs_g: 0, fat_g: 0 };

const r1 = (n: number) => Math.round(n * 10) / 10;

export function sum(items: readonly Totals[]): Totals {
  return items.reduce((t, i) => ({ kcal: t.kcal + i.kcal, protein_g: t.protein_g + i.protein_g, carbs_g: t.carbs_g + i.carbs_g, fat_g: t.fat_g + i.fat_g }), ZERO);
}

/** A reference food at a portion: its published per-100 g values times the grams. */
export function itemFromFood(food: FoodRow, grams: number, amount: string | null): MealItem {
  const k = grams / 100;
  return {
    name: displayName(food.name).slice(0, 80),
    amount,
    grams: r1(grams),
    kcal: r1(food.kcal_100g * k),
    protein_g: r1(food.protein_100g * k),
    carbs_g: r1(food.carbs_100g * k),
    fat_g: r1(food.fat_100g * k),
    source: "usda",
    source_ref: `${food.source}:${food.source_id}`,
    confidence: null,
    estimated: false,
  };
}

/**
 * A food from a photo or description estimate, matched to a reference food: the reference food's values
 * at the estimated grams, keeping the estimate's own name and how sure it was. Marked as an estimate,
 * because the food and the portion are both guesses until the person checks them.
 */
export function itemFromEstimate(food: FoodRow, f: ScanFood): MealItem {
  return { ...itemFromFood(food, f.grams, f.amount), name: f.name.slice(0, 80), source: "estimate", confidence: f.confidence, estimated: true };
}

/** The same item at a new weight: every number scales with it. Items without grams can't be scaled. */
export function scaleItem(item: MealItem, grams: number): MealItem {
  if (!item.grams || grams <= 0) return item;
  const k = grams / item.grams;
  return {
    ...item,
    grams: r1(grams),
    amount: null,
    kcal: r1(item.kcal * k),
    protein_g: r1(item.protein_g * k),
    carbs_g: r1(item.carbs_g * k),
    fat_g: r1(item.fat_g * k),
  };
}

/** The step for − / +: about a tenth of the portion, in friendly amounts. */
export function gramStep(grams: number): number {
  if (grams < 30) return 5;
  if (grams < 150) return 10;
  if (grams < 400) return 25;
  return 50;
}

/** A packaged product from Open Food Facts at a weight, or null when its label values are incomplete. */
export function itemFromProduct(code: string, product: NonNullable<OffProduct["product"]>, grams: number): MealItem | null {
  const n = product.nutriments;
  const kcal = n["energy-kcal_100g"];
  const p = n.proteins_100g;
  const c = n.carbohydrates_100g;
  const f = n.fat_100g;
  if (kcal == null || p == null || c == null || f == null || kcal > 950) return null;
  const k = grams / 100;
  const name = [product.product_name?.trim(), product.brands?.split(",")[0]?.trim()].filter(Boolean).join(" · ") || `Product ${code}`;
  return {
    name: name.slice(0, 80),
    amount: product.serving_size?.slice(0, 40) ?? null,
    grams: r1(grams),
    kcal: r1(kcal * k),
    protein_g: r1(p * k),
    carbs_g: r1(c * k),
    fat_g: r1(f * k),
    source: "open_food_facts",
    source_ref: `off:${code}`.slice(0, 80),
    confidence: null,
    estimated: false,
  };
}

/** USDA names read like "Bananas, raw"; FNDDS adds program words. Tidy the few that confuse people. */
export function displayName(name: string): string {
  return name.replace(/\s*\(Includes foods for USDA's Food Distribution Program\)/i, "").replace(/, NFS\b/g, "").trim();
}

/** Portion labels as people say them. FNDDS's "Quantity not specified" is its typical serving. */
export function portionLabel(label: string): string {
  if (/^quantity not specified$/i.test(label)) return "Typical serving";
  return label;
}

/** The likely meal for a time of day. */
export function slotFor(at: Date): MealSlot {
  const h = at.getHours();
  if (h >= 4 && h < 11) return "breakfast";
  if (h >= 11 && h < 15) return "lunch";
  if (h >= 17 && h < 22) return "dinner";
  return "snack";
}

export const SLOT_LABEL: Record<MealSlot, string> = { breakfast: "Breakfast", lunch: "Lunch", dinner: "Dinner", snack: "Snack" };

/** The phone's own calendar day, YYYY-MM-DD. */
export function dayKey(at: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${at.getFullYear()}-${p(at.getMonth() + 1)}-${p(at.getDate())}`;
}

export function addDays(key: string, by: number): string {
  const [y, m, d] = key.split("-").map(Number);
  return dayKey(new Date(y, m - 1, d + by));
}

/** Left of a target; never below zero (over is shown as "over", not a negative). */
export function remaining(target: number, eaten: number): { left: number; over: number } {
  return { left: Math.max(0, Math.round(target - eaten)), over: Math.max(0, Math.round(eaten - target)) };
}

// Suggested targets -------------------------------------------------------------------------------

export type Body = { sex: "female" | "male"; age: number; heightCm: number; weightKg: number; activity: ActivityLevel };
export type Targets = { calories: number; protein_g: number; carbs_g: number; fat_g: number };

// Multipliers by workouts a week (the standard exercise table). Until 2026-12-10 each level was one step too
// high: "very active" (6+ sessions) used 1.9, which is for hard daily training plus a physical job, and put a
// 94 kg, 185 cm 23-year-old on 3,290 kcal to lose fat. Now 2,930.
const ACTIVITY_FACTOR: Record<ActivityLevel, number> = { light: 1.3, moderate: 1.465, active: 1.55, very_active: 1.725 };

/** Activity from the workouts a week the person told us in onboarding (a starting point they can change). */
export function activityFromDays(days: number | null): ActivityLevel {
  if (days == null || days <= 2) return "light";
  if (days <= 4) return "moderate";
  if (days === 5) return "active";
  return "very_active";
}

/** Daily energy burned, estimated: Mifflin-St Jeor resting energy times an activity factor. */
export function maintenanceCalories(b: Body): number {
  const rest = 10 * b.weightKg + 6.25 * b.heightCm - 5 * b.age + (b.sex === "male" ? 5 : -161);
  return rest * ACTIVITY_FACTOR[b.activity];
}

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

/**
 * Suggested targets for a goal. Moderate on purpose: losing fat is at most 15% (and 500 kcal) under the
 * estimate, building muscle at most 10% (and 300 kcal) over, never below 1,200 kcal. Protein by body
 * weight (1.6 to 2.0 g/kg), fat about 28% of calories, carbs the rest.
 */
export function suggestTargets(goal: NutritionGoal, b: Body): Targets {
  const tdee = maintenanceCalories(b);
  const shift = goal === "lose_fat" ? -Math.min(500, tdee * 0.15) : goal === "build_muscle" ? Math.min(300, tdee * 0.1) : 0;
  const calories = clamp(Math.round((tdee + shift) / 10) * 10, CALORIE_LIMITS.min, CALORIE_LIMITS.max);
  const perKg = goal === "lose_fat" ? 2.0 : goal === "build_muscle" ? 1.8 : 1.6;
  const protein = clamp(Math.round(b.weightKg * perKg), 50, 300);
  const fat = clamp(Math.round((calories * 0.28) / 9), 35, 200);
  const carbs = Math.max(0, Math.round((calories - protein * 4 - fat * 9) / 4));
  return { calories, protein_g: protein, carbs_g: carbs, fat_g: fat };
}

/** How a suggestion was reached, in plain words, for the reveal at the end of the setup. */
export function explainTargets(goal: NutritionGoal, b: Body): { maintenance: number; lines: string[] } {
  const tdee = maintenanceCalories(b);
  const maintenance = Math.round(tdee / 10) * 10;
  const perKg = goal === "lose_fat" ? 2.0 : goal === "build_muscle" ? 1.8 : 1.6;
  const change =
    goal === "lose_fat"
      ? `About ${Math.round(Math.min(500, tdee * 0.15) / 10) * 10} kcal under that, for steady fat loss`
      : goal === "build_muscle"
        ? `About ${Math.round(Math.min(300, tdee * 0.1) / 10) * 10} kcal over that, for lean gains`
        : "No deficit or surplus";
  return {
    maintenance,
    lines: [`You burn about ${maintenance.toLocaleString()} kcal a day (an estimate)`, change, `Protein at ${perKg} g per kg of body weight`],
  };
}

// Units for the setup questions (stored in metric).
export const lbToKg = (lb: number) => Math.round((lb / 2.20462) * 10) / 10;
export const kgToLb = (kg: number) => Math.round(kg * 2.20462);
export const inToCm = (inches: number) => Math.round(inches * 2.54);
export const cmToIn = (cm: number) => Math.round(cm / 2.54);
/** Typed height in feet and inches: "6'1", "6 1", "6ft 1in" → 73; one number is feet up to 8, else inches. */
export function parseFeet(text: string): number | null {
  const n = text.match(/\d+(\.\d+)?/g)?.map(Number) ?? [];
  if (n.length === 0) return null;
  if (n.length >= 2) return Math.round(n[0] * 12 + n[1]);
  return Math.round(n[0] <= 8 ? n[0] * 12 : n[0]);
}

/** 69 → "5′ 9″". */
export const feetText = (inches: number) => `${Math.floor(inches / 12)}′ ${inches % 12}″`;

/** Calories implied by macro targets: shown when someone edits the macros by hand. */
export const macroCalories = (t: Pick<Targets, "protein_g" | "carbs_g" | "fat_g">) => t.protein_g * 4 + t.carbs_g * 4 + t.fat_g * 9;

export const GOAL_LABEL: Record<NutritionGoal, { label: string; detail: string }> = {
  build_muscle: { label: "Build muscle", detail: "A small surplus and plenty of protein" },
  lose_fat: { label: "Lose body fat", detail: "A moderate deficit, protein kept high" },
  maintain: { label: "Maintain my weight", detail: "Eat about what you burn" },
  consistency: { label: "Eat more consistently", detail: "Steady meals, no deficit or surplus" },
};

/** "≈ 640" for estimates, "640" otherwise. */
export function kcalText(kcal: number, estimated: boolean): string {
  return `${estimated ? "≈ " : ""}${Math.round(kcal).toLocaleString()}`;
}

// Fuel (personal XP for logging consistently; the server's my_fuel is the record) -------------------

/** Monday of the week a day falls in (YYYY-MM-DD), matching the server's weeks. */
export function weekStart(key: string): string {
  const [y, m, d] = key.split("-").map(Number);
  const back = (new Date(y, m - 1, d).getDay() + 6) % 7;
  return addDays(key, -back);
}

/**
 * Where today stands for Fuel, from the meals on the phone: it counts with 2 meals at least 2 hours apart.
 * Only a hint for the person; the XP comes from the server. Amounts never matter.
 */
export function fuelToday(meals: readonly { eaten_at: string }[]): { counts: boolean; hint: string } {
  if (meals.length === 0) return { counts: false, hint: "Log 2 meals today, at least 2 hours apart, to count today." };
  const times = meals.map((m) => new Date(m.eaten_at).getTime());
  const span = (Math.max(...times) - Math.min(...times)) / 3_600_000;
  if (meals.length >= FUEL.minMeals && span >= FUEL.minHoursApart) return { counts: true, hint: "Today counts." };
  if (meals.length === 1) return { counts: false, hint: "One more meal, 2 or more hours after your first, and today counts." };
  return { counts: false, hint: "Your meals are close together. One logged 2 hours from the others makes today count." };
}
