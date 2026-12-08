import type { FoodRow, LogMethod, MealItem, MealPayload, MealSlot } from "@squad-six/shared";
import * as Crypto from "expo-crypto";
import { useSyncExternalStore } from "react";
import type { LocalMeal } from "./diary";
import { dayKey, itemFromFood, scaleItem, slotFor } from "./model";

// The meal being put together before it is saved (the "plate"): from a photo estimate, a barcode, a search,
// a saved meal or typed in. Nothing here is in the diary until Save; leaving discards it. Items keep a
// little extra on the phone (the food's per-100 g values and portions) so a portion can be changed without
// another lookup. An item the estimate couldn't match to a reference food has no numbers yet and must be
// matched or typed in before the meal can be saved: the app never fills in numbers it doesn't have.

export type Portion = { label: string; grams: number };
export type PlateItem = MealItem & {
  key: string;
  portions?: Portion[];
  /** The reference food behind the numbers, for changing the portion. */
  food?: FoodRow;
  /** No numbers yet: the estimate named a food we couldn't find. */
  needsMatch?: boolean;
  /** What the estimate called it, to search with. */
  lookup?: string;
};

export type Plate = {
  clientId: string;
  /** Editing a saved meal (same client id) rather than a new one. */
  editing: boolean;
  title: string;
  titleEdited: boolean;
  slot: MealSlot;
  eatenAt: string;
  method: LogMethod;
  photoPath: string | null;
  photoUri: string | null;
  note: string | null;
  items: PlateItem[];
  /** Questions from the estimate: things a photo can't show (oil, sauce, sugar). */
  questions: string[];
};

let plate: Plate | null = null;
const listeners = new Set<() => void>();
const set = (next: Plate | null) => {
  plate = next;
  listeners.forEach((l) => l());
};

export const newKey = () => Crypto.randomUUID();

export function startPlate(method: LogMethod, items: PlateItem[], extra: Partial<Plate> = {}): Plate {
  const now = new Date();
  const p: Plate = {
    clientId: Crypto.randomUUID(),
    editing: false,
    title: items[0]?.name ?? "",
    titleEdited: false,
    slot: slotFor(now),
    eatenAt: now.toISOString(),
    method,
    photoPath: null,
    photoUri: null,
    note: null,
    items,
    questions: [],
    ...extra,
  };
  set(p);
  return p;
}

/** Opens a saved meal for editing. */
export function editMeal(m: LocalMeal) {
  set({
    clientId: m.client_meal_id,
    editing: true,
    title: m.title,
    titleEdited: true,
    slot: m.slot,
    eatenAt: m.eaten_at,
    method: m.method,
    photoPath: m.photo_path,
    photoUri: null,
    note: m.note,
    items: m.items.map((i) => ({ ...i, key: newKey() })),
    questions: [],
  });
}

export function updatePlate(change: Partial<Plate>) {
  if (plate) set({ ...plate, ...change });
}

/** Adds a food, or starts a plate with it when none is open. */
export function addToPlate(item: PlateItem, method: LogMethod) {
  if (!plate) return startPlate(method, [item]);
  const items = [...plate.items, item];
  set({ ...plate, items, title: plate.titleEdited ? plate.title : autoTitle(items) });
  return plate;
}

export function replaceItem(key: string, item: PlateItem) {
  if (!plate) return;
  const items = plate.items.map((i) => (i.key === key ? item : i));
  set({ ...plate, items, title: plate.titleEdited ? plate.title : autoTitle(items) });
}

export function removeItem(key: string) {
  if (!plate) return;
  const items = plate.items.filter((i) => i.key !== key);
  set({ ...plate, items, title: plate.titleEdited ? plate.title : autoTitle(items) });
}

/** A new weight for an item: from its reference food when known, else in proportion. */
export function regram(item: PlateItem, grams: number, amount: string | null = null): PlateItem {
  if (item.needsMatch) return { ...item, grams };
  if (item.food) {
    const fresh = itemFromFood(item.food, grams, amount);
    return { ...item, grams: fresh.grams, amount, kcal: fresh.kcal, protein_g: fresh.protein_g, carbs_g: fresh.carbs_g, fat_g: fresh.fat_g };
  }
  return { ...item, ...scaleItem(item, grams), amount };
}

export function clearPlate() {
  set(null);
}

/** "Rice, chicken and broccoli". */
export function autoTitle(items: readonly PlateItem[]): string {
  const names = items.map((i) => i.name.split(",")[0].trim()).filter(Boolean);
  if (names.length === 0) return "";
  if (names.length === 1) return names[0];
  const shown = names.slice(0, 3);
  const text = shown.length === 2 ? `${shown[0]} and ${shown[1]}` : `${shown[0]}, ${shown[1]} and ${shown[2]}`;
  return (names.length > 3 ? `${text} and more` : text).slice(0, 80);
}

/** The save_meal payload, or the reason it can't be saved yet. */
export function toPayload(p: Plate): { payload: MealPayload } | { problem: string } {
  if (p.items.length === 0) return { problem: "Add at least one food." };
  if (p.items.some((i) => i.needsMatch)) return { problem: "Match or fill in every food first." };
  const at = new Date(p.eatenAt);
  const items: MealItem[] = p.items.map(({ key: _k, portions: _p, food: _f, needsMatch: _n, lookup: _l, ...i }) => i);
  return {
    payload: {
      client_meal_id: p.clientId,
      eaten_at: at.toISOString(),
      local_date: dayKey(at),
      slot: p.slot,
      title: (p.title.trim() || autoTitle(p.items) || "Meal").slice(0, 80),
      method: p.method,
      photo_path: p.photoPath,
      note: p.note?.trim() || null,
      items,
    },
  };
}

const store = {
  subscribe(fn: () => void) {
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  },
  get: () => plate,
};

export function usePlate(): Plate | null {
  return useSyncExternalStore(store.subscribe, store.get);
}
