import { describe, expect, it } from "vitest";
import { localeCountry, parseChoice, resolveUnits } from "./units-choice";

describe("units", () => {
  it("follows the city's country when automatic", () => {
    expect(resolveUnits("auto", "US", "FR")).toBe("us");
    expect(resolveUnits("auto", "PR", null)).toBe("us");
    expect(resolveUnits("auto", "GB", "US")).toBe("metric");
    expect(resolveUnits("auto", "CA", null)).toBe("metric");
  });
  it("falls back to the phone's region, then US", () => {
    expect(resolveUnits("auto", null, "DE")).toBe("metric");
    expect(resolveUnits("auto", null, "US")).toBe("us");
    expect(resolveUnits("auto", null, null)).toBe("us");
  });
  it("keeps a choice the person made", () => {
    expect(resolveUnits("metric", "US", "US")).toBe("metric");
    expect(resolveUnits("us", "FR", "FR")).toBe("us");
  });
  it("reads stored values and locales safely", () => {
    expect([parseChoice(null), parseChoice("us"), parseChoice("metric"), parseChoice("x")]).toEqual(["auto", "us", "metric", "auto"]);
    expect([localeCountry("en-US"), localeCountry("fr_FR"), localeCountry("en")]).toEqual(["US", "FR", null]);
  });
});
