import { describe, expect, it } from "vitest";
import { mealPayloadSchema, offProductSchema, scanResultSchema } from "./nutrition";

const item = { name: "Rice", amount: "1 cup", grams: 158, kcal: 205, protein_g: 4.3, carbs_g: 44.6, fat_g: 0.5, source: "usda", source_ref: "usda_fndds:1", confidence: null, estimated: false };
const meal = {
  client_meal_id: "10000000-0000-4000-8000-000000000001",
  eaten_at: "2026-12-08T12:30:00+13:00",
  local_date: "2026-12-08",
  slot: "lunch",
  title: "Lunch",
  method: "search",
  photo_path: null,
  note: null,
  items: [item],
};

describe("mealPayloadSchema", () => {
  it("accepts a meal save_meal would take", () => {
    expect(mealPayloadSchema.safeParse(meal).success).toBe(true);
  });
  it("refuses an empty meal, an unknown source and out-of-range numbers", () => {
    expect(mealPayloadSchema.safeParse({ ...meal, items: [] }).success).toBe(false);
    expect(mealPayloadSchema.safeParse({ ...meal, items: [{ ...item, source: "guess" }] }).success).toBe(false);
    expect(mealPayloadSchema.safeParse({ ...meal, items: [{ ...item, kcal: 8000 }] }).success).toBe(false);
  });
});

describe("scanResultSchema", () => {
  it("reads a result and refuses one without foods", () => {
    const ok = { status: "ok", title: "Rice bowl", foods: [{ name: "Rice", lookup: "rice white cooked", grams: 180, amount: null, confidence: "medium" }], questions: [] };
    expect(scanResultSchema.safeParse(ok).success).toBe(true);
    expect(scanResultSchema.safeParse({ ...ok, foods: [] }).success).toBe(false);
    expect(scanResultSchema.safeParse({ status: "no_food", message: "No food in this photo." }).success).toBe(true);
  });
});

describe("offProductSchema", () => {
  it("keeps the numbers it can read and drops the rest", () => {
    const parsed = offProductSchema.parse({
      status: 1,
      product: { product_name: "Oat bar", nutriments: { "energy-kcal_100g": "410", proteins_100g: 8, carbohydrates_100g: "bad", fat_100g: 14 } },
    });
    expect(parsed.product?.nutriments["energy-kcal_100g"]).toBe(410);
    expect(parsed.product?.nutriments.carbohydrates_100g).toBeUndefined();
  });
});
