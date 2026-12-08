import { describe, expect, it } from "vitest";
import { allowanceError, scanRequestSchema, scanSettings, toScanResult } from "./food-scan";

const food = { name: "White rice", lookup: "Rice, white, cooked", grams: 180.4, amount: "1 cup", confidence: "medium" };

describe("toScanResult", () => {
  it("keeps a good answer, rounding grams", () => {
    const r = toScanResult({ status: "ok", message: "", title: "Rice bowl", foods: [food], questions: ["Cooked in oil?"] });
    expect(r).toEqual({ status: "ok", title: "Rice bowl", foods: [{ ...food, grams: 180 }], questions: ["Cooked in oil?"] });
  });
  it("drops impossible portions and caps the lists", () => {
    const r = toScanResult({ status: "ok", message: "", title: "x", foods: [food, { ...food, grams: 0 }, { ...food, grams: 9000 }], questions: ["a", "b", "c", "d"] });
    expect(r.status === "ok" && r.foods.length).toBe(1);
    expect(r.status === "ok" && r.questions.length).toBe(3);
  });
  it("turns an answer with no usable food, or nonsense, into unclear instead of guessing", () => {
    expect(toScanResult({ status: "ok", message: "", title: "x", foods: [{ ...food, grams: -1 }], questions: [] }).status).toBe("unclear");
    expect(toScanResult(null).status).toBe("unclear");
    expect(toScanResult({ status: "ok" }).status).toBe("unclear");
  });
  it("passes on no_food with a message", () => {
    expect(toScanResult({ status: "no_food", message: "", title: "", foods: [], questions: [] })).toEqual({ status: "no_food", message: "No food or drink found." });
  });
});

describe("scanRequestSchema", () => {
  it("accepts a JPEG or a description, and nothing else", () => {
    expect(scanRequestSchema.safeParse({ kind: "photo", image_base64: "/9j/" + "A".repeat(200) }).success).toBe(true);
    expect(scanRequestSchema.safeParse({ kind: "photo", image_base64: "iVBOR" + "A".repeat(200) }).success).toBe(false); // PNG
    expect(scanRequestSchema.safeParse({ kind: "text", text: "two eggs on toast" }).success).toBe(true);
    expect(scanRequestSchema.safeParse({ kind: "text", text: "x".repeat(501) }).success).toBe(false);
  });
});

describe("settings and errors", () => {
  it("is off without a key and defaults to the cheapest model", () => {
    expect(scanSettings({})).toEqual({ apiKey: null, model: "claude-haiku-5-5" });
    expect(scanSettings({ ANTHROPIC_API_KEY: " k ", FOOD_SCAN_MODEL: "claude-sonnet-5-5" })).toEqual({ apiKey: "k", model: "claude-sonnet-5-5" });
  });
  it("maps allowance refusals", () => {
    expect(allowanceError("scan_limit").status).toBe(429);
    expect(allowanceError("JWT expired").status).toBe(401);
    expect(allowanceError("boom").status).toBe(502);
  });
});
