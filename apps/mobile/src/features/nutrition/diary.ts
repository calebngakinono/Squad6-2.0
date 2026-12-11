import { mealPayloadSchema, mealRowSchema, nutritionGoalsSchema, type MealItem, type MealPayload, type MealRow, type NutritionGoals } from "@squad-six/shared";
import Storage from "expo-sqlite/kv-store";
import { useEffect, useSyncExternalStore } from "react";
import { supabase } from "@/lib/supabase";
import { addDays, dayKey, sum, type Totals } from "./model";

// The food diary on the phone. Saving shows the meal at once and sends it in the background; with no
// signal it waits in a queue on the phone and goes when the app is next opened or refreshed, so a meal is
// never lost. The server's copy (save_meal) is the record: its totals replace the phone's when it answers.
// A save carries the phone's own id for the meal, so a retry never makes a second one. Private: nothing
// here is shared with the squad or Social.

export type SaveState = "saved" | "saving" | "failed";
export type LocalMeal = MealPayload & Totals & { id: string | null; estimated: boolean; state: SaveState; error: string | null };

type Queued = { kind: "save"; payload: MealPayload } | { kind: "delete"; clientId: string; id: string; photo?: string | null };

type State = {
  userId: string | null;
  /** Meals by day (YYYY-MM-DD), newest first. */
  days: Record<string, LocalMeal[]>;
  queue: Queued[];
  goals: NutritionGoals | null;
  goalsLoaded: boolean;
  /** Chose "Skip for now" on the get-started screen (this phone only). */
  setupSkipped: boolean;
  /** Optional extras shown on the Nutrition tab, and the weight unit (this phone). */
  prefs: Prefs;
  /** Water per day (ml); days not yet sent to the server are in waterQueue. */
  water: Record<string, number>;
  waterQueue: string[];
  /** Days fetched from the server this session. */
  fetched: Record<string, true>;
};

export type Prefs = { water: boolean; weight: boolean; weightUnit: "kg" | "lb" };
const DEFAULT_PREFS: Prefs = { water: false, weight: false, weightUnit: "kg" };

const EMPTY: State = {
  userId: null,
  days: {},
  queue: [],
  goals: null,
  goalsLoaded: false,
  setupSkipped: false,
  prefs: DEFAULT_PREFS,
  water: {},
  waterQueue: [],
  fetched: {},
};
let state: State = EMPTY;
const listeners = new Set<() => void>();
const key = (userId: string) => `squadsix.nutrition.${userId}`;

// Saving to the phone. Writing the whole diary on every change blocked the app once per change, and a
// screen opening could make several in a row. Changes made in the same moment are now written once, just
// after. A change to what's waiting to be sent (meals, water) is written at once: it has to survive the
// app closing straight after.
let dirty = false;
let soon = false;

function saveDiaryNow() {
  if (!dirty || !state.userId) return;
  dirty = false;
  const { days, queue, goals, setupSkipped, prefs, water, waterQueue } = state;
  Storage.setItemSync(key(state.userId), JSON.stringify({ days, queue, goals, setupSkipped, prefs, water, waterQueue }));
}

function persist(now: boolean) {
  dirty = true;
  if (now) return saveDiaryNow();
  if (soon) return;
  soon = true;
  queueMicrotask(() => {
    soon = false;
    saveDiaryNow();
  });
}

function emit(next: Partial<State>, save = true) {
  const prev = state;
  state = { ...state, ...next };
  if (save && state.userId) persist(state.queue !== prev.queue || state.waterQueue !== prev.waterQueue);
  listeners.forEach((l) => l());
}

function load(userId: string) {
  if (state.userId === userId) return;
  saveDiaryNow(); // the previous person's pending changes go to their own key first
  let saved: Partial<State> = {};
  try {
    saved = JSON.parse(Storage.getItemSync(key(userId)) ?? "{}") as Partial<State>;
  } catch {
    saved = {};
  }
  // Called while rendering: set without notifying (the caller reads it straight after).
  state = { ...EMPTY, userId, days: saved.days ?? {}, queue: saved.queue ?? [], goals: saved.goals ?? null,
    setupSkipped: saved.setupSkipped ?? false,
    prefs: { ...DEFAULT_PREFS, ...saved.prefs },
    water: saved.water ?? {},
    waterQueue: saved.waterQueue ?? [],
  };
}

const fromRow = (r: MealRow): LocalMeal => ({
  client_meal_id: r.client_meal_id,
  eaten_at: r.eaten_at,
  local_date: r.local_date,
  slot: r.slot,
  title: r.title,
  method: r.method,
  photo_path: r.photo_path,
  note: r.note,
  items: [...r.meal_items].sort((a, b) => a.position - b.position).map(({ position: _p, ...i }) => i),
  kcal: r.kcal,
  protein_g: r.protein_g,
  carbs_g: r.carbs_g,
  fat_g: r.fat_g,
  id: r.id,
  estimated: r.estimated,
  state: "saved",
  error: null,
});

const toLocal = (p: MealPayload, prev: LocalMeal | undefined, s: SaveState): LocalMeal => ({
  ...p,
  ...sum(p.items),
  id: prev?.id ?? null,
  estimated: p.items.some((i) => i.estimated),
  state: s,
  error: null,
});

const byTime = (a: LocalMeal, b: LocalMeal) => b.eaten_at.localeCompare(a.eaten_at);

function putMeal(meal: LocalMeal) {
  const days = { ...state.days };
  // An edit can move a meal to another day: take it out of wherever it was.
  for (const d of Object.keys(days)) days[d] = days[d].filter((m) => m.client_meal_id !== meal.client_meal_id);
  days[meal.local_date] = [...(days[meal.local_date] ?? []), meal].sort(byTime);
  emit({ days });
}

function findMeal(clientId: string): LocalMeal | undefined {
  for (const list of Object.values(state.days)) {
    const m = list.find((x) => x.client_meal_id === clientId);
    if (m) return m;
  }
  return undefined;
}

// Server ------------------------------------------------------------------------------------------

const MEAL_COLUMNS =
  "id, client_meal_id, eaten_at, local_date, slot, title, method, photo_path, note, kcal, protein_g, carbs_g, fat_g, estimated, created_at, meal_items(position, name, amount, grams, kcal, protein_g, carbs_g, fat_g, source, source_ref, confidence, estimated)";

const reading = new Map<string, Promise<void>>();

/** Reads the server's meals for a range of days and merges them under anything still waiting to send. */
export function refreshDays(from: string, to: string): Promise<void> {
  // Screens opening together ask for the same days: one request answers them all.
  const k = `${state.userId}|${from}|${to}`;
  let p = reading.get(k);
  if (!p) {
    p = readDays(from, to).finally(() => reading.delete(k));
    reading.set(k, p);
  }
  return p;
}

async function readDays(from: string, to: string): Promise<void> {
  const userId = state.userId;
  if (!userId) return;
  const { data, error } = await supabase
    .from("meals")
    .select(MEAL_COLUMNS)
    .is("deleted_at", null)
    .gte("local_date", from)
    .lte("local_date", to)
    .order("eaten_at", { ascending: false });
  if (error || state.userId !== userId) return;
  const rows = data.flatMap((d) => {
    const parsed = mealRowSchema.safeParse(d);
    return parsed.success ? [fromRow(parsed.data)] : [];
  });
  const waiting = new Set(state.queue.flatMap((q) => (q.kind === "save" ? [q.payload.client_meal_id] : [q.clientId])));
  const days = { ...state.days };
  const fetched = { ...state.fetched };
  for (let d = from; d <= to; d = addDays(d, 1)) {
    const kept = (days[d] ?? []).filter((m) => waiting.has(m.client_meal_id) || m.state === "failed");
    const fresh = rows.filter((r) => r.local_date === d && !waiting.has(r.client_meal_id));
    days[d] = [...kept, ...fresh].sort(byTime);
    fetched[d] = true;
  }
  emit({ days, fetched });
}

let flushing: Promise<void> | null = null;

/** Sends water and meals waiting on the phone, then re-reads two weeks. Used by pull to refresh. */
export async function refreshAll(today: string): Promise<void> {
  await Promise.all([flushDiary(), flushWater()]);
  await Promise.all([refreshDays(addDays(today, -13), today), refreshGoals(), refreshWater(addDays(today, -13), today)]);
}

/** Sends whatever is waiting, oldest first. Stops at the first network failure and tries again later. */
export function flushDiary(): Promise<void> {
  flushing ??= (async () => {
    try {
      while (state.queue.length > 0) {
        const next = state.queue[0];
        const userId = state.userId;
        if (next.kind === "save") {
          const { data, error } = await supabase.rpc("save_meal", { meal: next.payload });
          if (state.userId !== userId) return;
          if (error) {
            // A refusal (bad numbers) won't succeed on retry: mark it so the person can fix it.
            if (error.code === "P0001" || error.code?.startsWith("22") || error.code?.startsWith("23")) {
              const prev = findMeal(next.payload.client_meal_id);
              if (prev) putMeal({ ...prev, state: "failed", error: SAVE_ERRORS[error.message] ?? "This meal couldn't be saved." });
              emit({ queue: state.queue.slice(1) });
              continue;
            }
            const prev = findMeal(next.payload.client_meal_id);
            if (prev && prev.state !== "saving") putMeal({ ...prev, state: "saving" });
            return; // offline or the server is busy: keep it for later
          }
          const prev = findMeal(next.payload.client_meal_id);
          if (prev) putMeal({ ...prev, id: data, state: "saved", error: null });
          emit({ queue: state.queue.slice(1) });
        } else {
          const { error } = await supabase.rpc("delete_meal", { meal_id: next.id });
          if (state.userId !== userId) return;
          if (error && error.code !== "P0001") return; // try again later; "meal_not_found" means it's already gone
          // The meal's photo goes with it (only its owner could read it anyway).
          if (next.photo) void supabase.storage.from("meal-photos").remove([next.photo]);
          emit({ queue: state.queue.slice(1) });
        }
      }
    } catch {
      // Offline: the queue stays on the phone.
    } finally {
      flushing = null;
    }
  })();
  return flushing;
}

const SAVE_ERRORS: Record<string, string> = {
  implausible_item: "One of the foods has numbers that can't be right. Check the calories and macros.",
  invalid_meal: "Something in this meal is missing or out of range.",
  invalid_item: "One of the foods is missing a value.",
  photo_not_mine: "The photo couldn't be attached.",
};

// Actions -----------------------------------------------------------------------------------------

/** Saves a new meal or an edit (same client id). Shows it at once; sends it in the background. */
export function saveMeal(payload: MealPayload): { ok: true } | { ok: false; message: string } {
  const parsed = mealPayloadSchema.safeParse(payload);
  if (!parsed.success) return { ok: false, message: "Something in this meal is missing or out of range." };
  const prev = findMeal(parsed.data.client_meal_id);
  putMeal(toLocal(parsed.data, prev, "saving"));
  // A newer save of the same meal replaces any older one still waiting.
  emit({ queue: [...state.queue.filter((q) => !(q.kind === "save" && q.payload.client_meal_id === parsed.data.client_meal_id)), { kind: "save", payload: parsed.data }] });
  void flushDiary();
  return { ok: true };
}

/** Removes a meal. One that never reached the server simply stops waiting. */
export function deleteMeal(clientId: string) {
  const meal = findMeal(clientId);
  const days = { ...state.days };
  for (const d of Object.keys(days)) days[d] = days[d].filter((m) => m.client_meal_id !== clientId);
  const queue = state.queue.filter((q) => !(q.kind === "save" && q.payload.client_meal_id === clientId));
  if (meal?.id) queue.push({ kind: "delete", clientId, id: meal.id, photo: meal.photo_path });
  emit({ days, queue });
  void flushDiary();
}

export function mealByClientId(clientId: string): LocalMeal | undefined {
  return findMeal(clientId);
}

// Targets -----------------------------------------------------------------------------------------

let readingGoals: Promise<void> | null = null;

export function refreshGoals(): Promise<void> {
  readingGoals ??= readGoals().finally(() => {
    readingGoals = null;
  });
  return readingGoals;
}

async function readGoals(): Promise<void> {
  const userId = state.userId;
  if (!userId) return;
  const { data, error } = await supabase
    .from("nutrition_goals")
    .select("goal, calories, protein_g, carbs_g, fat_g, method, sex, birth_year, height_cm, weight_kg, activity, water_ml")
    .eq("user_id", userId)
    .maybeSingle();
  if (state.userId !== userId) return;
  if (error) return emit({ goalsLoaded: true }, false);
  const parsed = data ? nutritionGoalsSchema.safeParse(data) : null;
  emit({ goals: parsed?.success ? parsed.data : state.goals, goalsLoaded: true });
}

export async function saveGoals(goals: NutritionGoals): Promise<void> {
  const userId = state.userId;
  if (!userId) throw new Error("not_signed_in");
  const parsed = nutritionGoalsSchema.parse(goals);
  const { error } = await supabase.from("nutrition_goals").upsert({ user_id: userId, ...parsed, updated_at: new Date().toISOString() });
  if (error) throw error;
  emit({ goals: parsed });
}

// Water and extras ---------------------------------------------------------------------------------

export function setPrefs(change: Partial<Prefs>) {
  emit({ prefs: { ...state.prefs, ...change } });
}

/** Sets a day's water (ml), at once on the phone; sent in the background. */
export function setWater(day: string, ml: number) {
  const value = Math.max(0, Math.min(10000, Math.round(ml)));
  emit({ water: { ...state.water, [day]: value }, waterQueue: [...state.waterQueue.filter((d) => d !== day), day] });
  void flushWater();
}

let flushingWater = false;
async function flushWater() {
  if (flushingWater) return;
  flushingWater = true;
  try {
    while (state.waterQueue.length > 0 && state.userId) {
      const userId = state.userId;
      const day = state.waterQueue[0];
      const { error } = await supabase
        .from("water_days")
        .upsert({ user_id: userId, local_date: day, ml: state.water[day] ?? 0, updated_at: new Date().toISOString() });
      if (error || state.userId !== userId) return;
      emit({ waterQueue: state.waterQueue.filter((d) => d !== day) });
    }
  } catch {
    // Offline: tried again on the next refresh.
  } finally {
    flushingWater = false;
  }
}

async function refreshWater(from: string, to: string) {
  const userId = state.userId;
  if (!userId) return;
  const { data, error } = await supabase.from("water_days").select("local_date, ml").gte("local_date", from).lte("local_date", to);
  if (error || state.userId !== userId) return;
  const water = { ...state.water };
  for (const r of data ?? []) if (!state.waterQueue.includes(r.local_date)) water[r.local_date] = r.ml;
  emit({ water });
}

/** "Skip for now" on the get-started screen: show the diary; targets can be set later. */
export function skipSetup(skipped = true) {
  emit({ setupSkipped: skipped });
}

// Hooks -------------------------------------------------------------------------------------------

const store = {
  subscribe(fn: () => void) {
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  },
  get: () => state,
};

// Each Nutrition screen opening used to read the diary again, so moving between them sent the same
// requests three or four times. Now opening a screen reads it only if it hasn't been read in the last
// minute; pull to refresh (refreshAll) always reads.
const FRESH_MS = 60_000;
let lastSync: { userId: string; at: number } | null = null;

/** Opens the diary for a user: reads two weeks and the targets unless that was done a moment ago, and sends anything waiting. */
export function openDiary(userId: string) {
  load(userId);
  void flushDiary();
  const now = Date.now();
  if (lastSync?.userId === userId && now - lastSync.at < FRESH_MS) return;
  lastSync = { userId, at: now };
  const today = dayKey(new Date(now));
  void refreshDays(addDays(today, -13), today);
  void refreshGoals();
  void flushWater().then(() => refreshWater(addDays(today, -13), today));
}

/** The diary for a user. Reads the last two weeks and the targets when first used, then sends anything waiting. */
export function useDiary(userId: string) {
  load(userId);
  const s = useSyncExternalStore(store.subscribe, store.get);
  useEffect(() => {
    openDiary(userId);
  }, [userId]);
  return s;
}

/** Foods logged recently, newest first, one per name: the quickest way to log a repeat. */
export function recentItems(s: Pick<State, "days">, limit = 12): MealItem[] {
  const seen = new Set<string>();
  const out: MealItem[] = [];
  const meals = Object.values(s.days).flat().sort(byTime);
  for (const m of meals) {
    for (const i of m.items) {
      const k = i.name.toLowerCase();
      if (seen.has(k)) continue;
      seen.add(k);
      out.push(i);
      if (out.length >= limit) return out;
    }
  }
  return out;
}

/** A day's totals and whether any of it is an estimate. */
export function dayTotals(meals: readonly LocalMeal[]): Totals & { estimated: boolean } {
  return { ...sum(meals), estimated: meals.some((m) => m.estimated) };
}
