import type { ScanFood, ScanResult } from "@squad-six/shared";
import * as Crypto from "expo-crypto";
import { useSyncExternalStore } from "react";
import { bytesToBase64 } from "@/lib/jpeg";
import { preparePhoto } from "@/features/photos/api";
import { matchFood, requestScan, SCAN_ERROR_TEXT, type ScanError } from "./api";
import { itemFromEstimate } from "./model";
import { newKey, startPlate, type PlateItem } from "./plate";

// Photo estimates waiting on the Nutrition tab. Taking a photo returns to the dashboard at once with a card
// that says it's being looked at; when the estimate is back the card opens the meal to check. The photo
// stays on the phone until the meal is saved. If estimates are off, out for today or fail, the card
// says so and still opens the meal with the photo, so the person can add the foods themselves.

export type Scan = {
  id: string;
  uri: string;
  startedAt: number;
  status: "analyzing" | "ready" | "failed";
  /** Ready: the foods to check. */
  items?: PlateItem[];
  title?: string;
  questions?: string[];
  /** Failed: what happened, in plain words, and whether trying again could help. */
  message?: string;
  retry?: boolean;
};

let scans: Scan[] = [];
const listeners = new Set<() => void>();
const set = (next: Scan[]) => {
  scans = next;
  listeners.forEach((l) => l());
};
const patch = (id: string, change: Partial<Scan>) => set(scans.map((s) => (s.id === id ? { ...s, ...change } : s)));

/** Matches each estimated food to a reference food. One that can't be matched comes back with no numbers. */
export async function itemsFromEstimate(foods: readonly ScanFood[]): Promise<PlateItem[]> {
  return Promise.all(
    foods.map(async (f): Promise<PlateItem> => {
      const food = await matchFood(f.lookup, f.name).catch(() => null);
      if (food) return { ...itemFromEstimate(food, f), key: newKey(), food, portions: food.portions, lookup: f.lookup };
      return {
        key: newKey(),
        name: f.name,
        amount: f.amount,
        grams: f.grams,
        kcal: 0,
        protein_g: 0,
        carbs_g: 0,
        fat_g: 0,
        source: "estimate",
        source_ref: null,
        confidence: f.confidence,
        estimated: true,
        needsMatch: true,
        lookup: f.lookup,
      };
    }),
  );
}

function failure(error: ScanError): Pick<Scan, "message" | "retry"> {
  return { message: SCAN_ERROR_TEXT[error], retry: error === "offline" || error === "unavailable" };
}

async function run(id: string) {
  const scan = scans.find((s) => s.id === id);
  if (!scan) return;
  let base64: string;
  try {
    const photo = await preparePhoto(scan.uri, "meal-photos");
    base64 = bytesToBase64(photo.bytes);
  } catch {
    return patch(id, { status: "failed", message: "That photo couldn't be read. Try another one.", retry: false });
  }
  const answer = await requestScan({ kind: "photo", image_base64: base64 });
  if (!scans.some((s) => s.id === id)) return; // dismissed meanwhile
  if (!answer.ok) return patch(id, { status: "failed", ...failure(answer.error) });
  const r: ScanResult = answer.result;
  if (r.status !== "ok") return patch(id, { status: "failed", message: r.message, retry: false });
  const items = await itemsFromEstimate(r.foods);
  patch(id, { status: "ready", items, title: r.title, questions: r.questions });
}

/** Starts an estimate for a photo just taken or picked. */
export function startPhotoScan(uri: string): string {
  const id = Crypto.randomUUID();
  set([{ id, uri, startedAt: Date.now(), status: "analyzing" }, ...scans]);
  void run(id);
  return id;
}

export function retryScan(id: string) {
  patch(id, { status: "analyzing", message: undefined, retry: undefined });
  void run(id);
}

export function dismissScan(id: string) {
  set(scans.filter((s) => s.id !== id));
}

/** Opens the scan as a meal to check (or, after a failure, an empty meal with the photo). */
export function openScan(id: string): boolean {
  const scan = scans.find((s) => s.id === id);
  if (!scan || scan.status === "analyzing") return false;
  startPlate("photo", scan.items ?? [], { title: scan.title ?? "", photoUri: scan.uri, questions: scan.questions ?? [] });
  dismissScan(id);
  return true;
}

const store = {
  subscribe(fn: () => void) {
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  },
  get: () => scans,
};

export function useScans(): Scan[] {
  return useSyncExternalStore(store.subscribe, store.get);
}
