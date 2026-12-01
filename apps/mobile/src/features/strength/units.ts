// Weights are stored in kilograms (0.1 kg precision, like the database); people see and type their own unit.

export type WeightUnit = "kg" | "lb";

const LB_PER_KG = 2.2046226218;

/** kg → the person's unit, rounded to what plates and dumbbells actually come in (0.5). */
export function fromKg(kg: number, unit: WeightUnit): number {
  const v = unit === "kg" ? kg : kg * LB_PER_KG;
  return Math.round(v * 2) / 2;
}

/** The person's unit → kg at the database's precision. */
export function toKg(value: number, unit: WeightUnit): number {
  const kg = unit === "kg" ? value : value / LB_PER_KG;
  return Math.round(kg * 10) / 10;
}

export function formatWeight(kg: number, unit: WeightUnit): string {
  return `${trim(fromKg(kg, unit))} ${unit}`;
}

/** A number without a pointless ".0". */
export const trim = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));

/** One step up in weight: the smallest jump most gyms allow. */
export const weightStep = (unit: WeightUnit) => (unit === "kg" ? 2.5 : 5);

/** Parses what someone typed ("62,5" works too). null for empty; NaN for nonsense. */
export function parseNumber(text: string): number | null {
  const t = text.trim().replace(",", ".");
  if (t === "") return null;
  return /^\d+(\.\d+)?$/.test(t) ? Number(t) : NaN;
}

export function formatSeconds(s: number): string {
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  const r = s % 60;
  return r === 0 ? `${m} min` : `${m}:${String(r).padStart(2, "0")}`;
}
