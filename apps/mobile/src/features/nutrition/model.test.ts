import type { FoodRow } from "@squad-six/shared";
import { describe, expect, it } from "vitest";
import { addDays, cmToIn, dayKey, displayName, explainTargets, feetText, inToCm, kgToLb, lbToKg, fuelToday, weekStart, gramStep, itemFromEstimate, itemFromFood, itemFromProduct, maintenanceCalories, parseFeet, portionLabel, remaining, scaleItem, slotFor, suggestTargets, sum } from "./model";

const rice: FoodRow = {
  id: 1, source: "usda_fndds", source_id: "2708408", name: "Rice, white, cooked, no added fat", category: "Rice",
  kcal_100g: 129, protein_100g: 2.7, carbs_100g: 28, fat_100g: 0.3, fiber_100g: 0.4, portions: [{ label: "1 cup, cooked", grams: 158 }],
};

describe("itemFromFood / scaleItem", () => {
  it("scales the published per-100 g values to the portion and keeps the source", () => {
    const item = itemFromFood(rice, 158, "1 cup, cooked");
    expect(item).toMatchObject({ kcal: 203.8, protein_g: 4.3, carbs_g: 44.2, fat_g: 0.5, source: "usda", source_ref: "usda_fndds:2708408", estimated: false });
  });
  it("scales every number with the grams, and leaves items without grams alone", () => {
    const half = scaleItem(itemFromFood(rice, 200, null), 100);
    expect(half).toMatchObject({ grams: 100, kcal: 129, carbs_g: 28 });
    const noGrams = { ...half, grams: null };
    expect(scaleItem(noGrams, 50)).toBe(noGrams);
  });
  it("steps portions in friendly amounts", () => {
    expect([gramStep(20), gramStep(100), gramStep(200), gramStep(500)]).toEqual([5, 10, 25, 50]);
  });
});

describe("itemFromProduct", () => {
  it("uses the label's per-100 g values", () => {
    const item = itemFromProduct("123", { product_name: "Oat bar", brands: "Brand, Other", nutriments: { "energy-kcal_100g": 400, proteins_100g: 10, carbohydrates_100g: 60, fat_100g: 12 } }, 40);
    expect(item).toMatchObject({ name: "Oat bar · Brand", kcal: 160, protein_g: 4, source: "open_food_facts", source_ref: "off:123" });
  });
  it("refuses a product with missing label values instead of guessing", () => {
    expect(itemFromProduct("1", { product_name: "x", nutriments: { "energy-kcal_100g": 400 } }, 40)).toBeNull();
  });
});

describe("targets", () => {
  const body = { sex: "male" as const, age: 30, heightCm: 180, weightKg: 80, activity: "moderate" as const };
  it("estimates maintenance with Mifflin-St Jeor", () => {
    expect(Math.round(maintenanceCalories(body))).toBe(2608); // (800 + 1125 - 150 + 5) × 1.465
  });
  it("keeps deficits and surpluses moderate and never goes below 1,200", () => {
    expect(suggestTargets("lose_fat", body).calories).toBe(2220); // 15% capped by 500 → 2608 − 391
    expect(suggestTargets("build_muscle", body).calories).toBe(2870); // +10% = 261
    expect(suggestTargets("maintain", body).calories).toBe(2610);
    // Caleb's numbers (2026-12-10 audit): 6+ sessions a week, losing fat. Was 3,290 with the old ×1.9.
    const caleb = { sex: "male" as const, age: 23, heightCm: 185, weightKg: 94, activity: "very_active" as const };
    expect(suggestTargets("lose_fat", caleb)).toEqual({ calories: 2930, protein_g: 188, carbs_g: 340, fat_g: 91 });
    const small = { sex: "female" as const, age: 60, heightCm: 150, weightKg: 45, activity: "light" as const };
    expect(suggestTargets("lose_fat", small).calories).toBeGreaterThanOrEqual(1200);
  });
  it("splits macros that add back up to the calories", () => {
    const t = suggestTargets("build_muscle", body);
    expect(t.protein_g).toBe(144);
    expect(Math.abs(t.protein_g * 4 + t.carbs_g * 4 + t.fat_g * 9 - t.calories)).toBeLessThan(10);
  });
});

describe("typed height", () => {
  it("reads feet and inches however they're typed", () => {
    expect([parseFeet("6'1"), parseFeet("6 1"), parseFeet("6ft 1in"), parseFeet("6"), parseFeet("73"), parseFeet("")]).toEqual([73, 73, 73, 72, 73, null]);
  });
});

describe("days, slots and words", () => {
  it("names the meal by time of day", () => {
    expect(slotFor(new Date(2026, 11, 8, 7))).toBe("breakfast");
    expect(slotFor(new Date(2026, 11, 8, 12))).toBe("lunch");
    expect(slotFor(new Date(2026, 11, 8, 19))).toBe("dinner");
    expect(slotFor(new Date(2026, 11, 8, 23))).toBe("snack");
  });
  it("counts days on the phone's calendar", () => {
    expect(dayKey(new Date(2026, 0, 5))).toBe("2026-01-05");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
  });
  it("never shows a negative remainder", () => {
    expect(remaining(2000, 2150)).toEqual({ left: 0, over: 150 });
    expect(remaining(2000, 1500.4)).toEqual({ left: 500, over: 0 });
  });
  it("tidies USDA wording", () => {
    expect(displayName("Oatmeal, NFS")).toBe("Oatmeal");
    expect(portionLabel("Quantity not specified")).toBe("Typical serving");
  });
  it("sums totals", () => {
    expect(sum([{ kcal: 1, protein_g: 2, carbs_g: 3, fat_g: 4 }, { kcal: 1, protein_g: 2, carbs_g: 3, fat_g: 4 }])).toEqual({ kcal: 2, protein_g: 4, carbs_g: 6, fat_g: 8 });
  });
});

describe("itemFromEstimate", () => {
  it("uses the reference food's values at the estimated grams and marks it as an estimate", () => {
    const i = itemFromEstimate(rice, { name: "Jasmine rice", lookup: "Rice, white, cooked", grams: 200, amount: "1 bowl", confidence: "medium" });
    expect(i).toMatchObject({ name: "Jasmine rice", grams: 200, kcal: 258, source: "estimate", source_ref: "usda_fndds:2708408", confidence: "medium", estimated: true, amount: "1 bowl" });
  });
});

describe("Fuel", () => {
  it("weeks start on Monday", () => {
    expect(weekStart("2026-12-08")).toBe("2026-12-07");
    expect(weekStart("2026-12-13")).toBe("2026-12-07");
    expect(weekStart("2026-12-07")).toBe("2026-12-07");
  });
  it("today counts with 2 meals at least 2 hours apart, whatever was eaten", () => {
    expect(fuelToday([]).counts).toBe(false);
    expect(fuelToday([{ eaten_at: "2026-12-08T08:00:00Z" }]).counts).toBe(false);
    expect(fuelToday([{ eaten_at: "2026-12-08T08:00:00Z" }, { eaten_at: "2026-12-08T09:00:00Z" }]).counts).toBe(false);
    expect(fuelToday([{ eaten_at: "2026-12-08T08:00:00Z" }, { eaten_at: "2026-12-08T10:00:00Z" }]).counts).toBe(true);
  });
});

describe("setup helpers", () => {
  it("converts units both ways", () => {
    expect(lbToKg(154)).toBe(69.9);
    expect(kgToLb(70)).toBe(154);
    expect(inToCm(69)).toBe(175);
    expect(cmToIn(175)).toBe(69);
    expect(feetText(69)).toBe("5′ 9″");
  });
  it("explains a suggestion in plain words", () => {
    const e = explainTargets("lose_fat", { sex: "female", age: 30, heightCm: 165, weightKg: 65, activity: "moderate" });
    expect(e.maintenance).toBeGreaterThan(1800);
    expect(e.lines[1]).toMatch(/under that/);
    expect(e.lines[2]).toBe("Protein at 2 g per kg of body weight");
  });
});
