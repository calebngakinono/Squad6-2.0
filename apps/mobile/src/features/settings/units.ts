import Storage from "expo-sqlite/kv-store";
import { useSyncExternalStore } from "react";

// Units for the whole app (Caleb, 2026-12-10): US (pounds, feet and inches, miles) by default, Metric
// (kilograms, centimetres, kilometres) in Settings. Gym weights, run distances and nutrition all follow it.
// A per-phone preference like Appearance, read synchronously so stores outside React can use it too.
// Everything is still stored in metric; this only changes what people see and type.

export type UnitSystem = "us" | "metric";
export const UNIT_CHOICES = [
  { value: "us", label: "US (lb, ft, mi)" },
  { value: "metric", label: "Metric (kg, cm, km)" },
] as const satisfies readonly { value: UnitSystem; label: string }[];

const KEY = "units";
const listeners = new Set<() => void>();

export function parseUnits(raw: string | null): UnitSystem {
  return raw === "metric" ? "metric" : "us";
}

let current: UnitSystem | null = null;

/** The chosen system (US until someone picks Metric). */
export function unitSystem(): UnitSystem {
  if (current === null) {
    try {
      current = parseUnits(Storage.getItemSync(KEY));
    } catch {
      current = "us";
    }
  }
  return current;
}

export function setUnitSystem(next: UnitSystem): void {
  current = next;
  Storage.setItemSync(KEY, next);
  listeners.forEach((fn) => fn());
}

/** Re-renders when the choice changes. */
export function useUnitSystem(): UnitSystem {
  return useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => {
        listeners.delete(fn);
      };
    },
    unitSystem,
  );
}

/** Distances in miles (US) or kilometres. */
export const prefersMiles = () => unitSystem() === "us";
/** Body and gym weight in pounds (US) or kilograms. */
export const weightUnitFor = (s: UnitSystem): "kg" | "lb" => (s === "us" ? "lb" : "kg");
