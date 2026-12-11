// Pure rules for the Units setting (tested; units.ts does the storing).

export type UnitSystem = "us" | "metric";
/** What the person picked: Automatic (from their city) unless they chose one themselves. */
export type UnitChoice = "auto" | UnitSystem;

// Countries that weigh in pounds and measure road distance in miles: the United States and its
// territories, plus Liberia and Myanmar. Everyone else gets metric.
const US_UNITS = new Set(["US", "PR", "GU", "VI", "AS", "MP", "UM", "LR", "MM"]);

export function parseChoice(raw: string | null): UnitChoice {
  return raw === "us" || raw === "metric" ? raw : "auto";
}

/** The country code from a locale like "en-US" (null when it has none). */
export function localeCountry(locale: string): string | null {
  const m = locale.match(/[-_]([A-Z]{2})\b/);
  return m ? m[1] : null;
}

/**
 * The system to show. Automatic follows the profile city's country; with no city yet, the phone's region;
 * with neither, US (the app's first market).
 */
export function resolveUnits(choice: UnitChoice, cityCountry: string | null, phoneCountry: string | null): UnitSystem {
  if (choice !== "auto") return choice;
  const country = cityCountry ?? phoneCountry;
  if (!country) return "us";
  return US_UNITS.has(country.toUpperCase()) ? "us" : "metric";
}
