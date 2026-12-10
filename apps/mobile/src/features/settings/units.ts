import Storage from "expo-sqlite/kv-store";
import { useSyncExternalStore } from "react";
import { supabase } from "@/lib/supabase";
import { localeCountry, parseChoice, resolveUnits, type UnitChoice, type UnitSystem } from "./units-choice";

// Units for the whole app (Caleb, 2026-12-10): automatic from the profile city's country (a US city shows
// pounds, feet and inches, miles; anywhere else kilograms, centimetres, kilometres), with a quiet override
// in Settings. Gym weights, run distances and nutrition all follow it. Everything is stored in metric;
// this only changes what people see and type. Kept on the phone, read synchronously so stores outside
// React can use it too.

export type { UnitChoice, UnitSystem } from "./units-choice";

const CHOICE = "units";
const COUNTRY = "units.cityCountry";
const listeners = new Set<() => void>();

const read = (key: string) => {
  try {
    return Storage.getItemSync(key);
  } catch {
    return null;
  }
};

let choice: UnitChoice | null = null;
let cityCountry: string | null | undefined;
let resolved: UnitSystem | null = null;

function compute(): UnitSystem {
  choice ??= parseChoice(read(CHOICE));
  if (cityCountry === undefined) cityCountry = read(COUNTRY);
  return resolveUnits(choice, cityCountry, localeCountry(Intl.DateTimeFormat().resolvedOptions().locale));
}

function changed() {
  resolved = compute();
  listeners.forEach((fn) => fn());
}

/** The system to show now. */
export function unitSystem(): UnitSystem {
  resolved ??= compute();
  return resolved;
}

/** What the person picked (Automatic by default). */
export function unitChoice(): UnitChoice {
  choice ??= parseChoice(read(CHOICE));
  return choice;
}

export function setUnitChoice(next: UnitChoice): void {
  choice = next;
  Storage.setItemSync(CHOICE, next);
  changed();
}

/** Re-reads the profile city's country (at start-up and after the city changes). */
export async function refreshUnitCountry(userId: string): Promise<void> {
  const { data } = await supabase.from("profiles").select("cities(country_code)").eq("id", userId).maybeSingle();
  const joined = (data as { cities?: { country_code?: string } | { country_code?: string }[] | null } | null)?.cities;
  const code = (Array.isArray(joined) ? joined[0]?.country_code : joined?.country_code) ?? null;
  if (code === (cityCountry ?? read(COUNTRY))) return;
  cityCountry = code;
  if (code) Storage.setItemSync(COUNTRY, code);
  else Storage.removeItemSync(COUNTRY);
  changed();
}

const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
};

/** Re-renders when the units change. */
export function useUnitSystem(): UnitSystem {
  return useSyncExternalStore(subscribe, unitSystem);
}

export function useUnitChoice(): UnitChoice {
  return useSyncExternalStore(subscribe, unitChoice);
}

/** Distances in miles (US) or kilometres. */
export const prefersMiles = () => unitSystem() === "us";
/** Body and gym weight in pounds (US) or kilograms. */
export const weightUnitFor = (s: UnitSystem): "kg" | "lb" => (s === "us" ? "lb" : "kg");

export const UNIT_LABEL: Record<UnitSystem, string> = { us: "US (lb, ft, mi)", metric: "Metric (kg, cm, km)" };
