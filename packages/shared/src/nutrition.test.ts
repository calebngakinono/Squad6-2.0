import { describe, expect, it } from "vitest";
import { mealPayloadSchema, nutritionAccessLine, offProductSchema, scanResultSchema } from "./nutrition";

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

describe("nutritionAccessLine", () => {
  const base = { subscriptions_live: false, member: false, expires_at: null, will_renew: null, daily_scans: 40, scans_left: 38, price_label: null };
  const date = (iso: string) => iso.slice(0, 10);
  it("says estimates are free while subscriptions are off, with no price or purchase", () => {
    expect(nutritionAccessLine(base, date)).toBe("Photo estimates are free for everyone for now. 38 of 40 photo estimates left today.");
  });
  it("tells a member when it renews or ends", () => {
    const m = { ...base, subscriptions_live: true, member: true, expires_at: "2027-01-19T00:00:00Z", will_renew: true, daily_scans: 60, scans_left: 60 };
    expect(nutritionAccessLine(m, date)).toMatch(/^You have Squad Six Nutrition\. Renews 2027-01-19\./);
    expect(nutritionAccessLine({ ...m, will_renew: false }, date)).toMatch(/Ends 2027-01-19\./);
  });
  it("shows the configured price to others and keeps free logging free", () => {
    const f = { ...base, subscriptions_live: true, daily_scans: 0, scans_left: 0, price_label: "$4.99 a month" };
    expect(nutritionAccessLine(f, date)).toBe("Photo estimates come with Squad Six Nutrition ($4.99 a month). Search, barcode and typed entries are always free.");
    expect(nutritionAccessLine({ ...f, daily_scans: 5, scans_left: 2 }, date)).toMatch(/^2 of 5 .* adds more/);
  });
});
