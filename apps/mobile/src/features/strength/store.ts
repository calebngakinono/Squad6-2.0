import * as Crypto from "expo-crypto";
import Storage from "expo-sqlite/kv-store";
import { useEffect, useSyncExternalStore } from "react";
import { supabase } from "@/lib/supabase";
import { usesMiles } from "@/features/workout/tracking/track";
import { summarize, type LoggedRow, type PastWorkout } from "./history";
import { exerciseByName, type Access, type Measure } from "./library";
import type { Plan } from "./plan";
import { isAccess, parseProgress, parseSetup, type PlanProgress, type Setup } from "./setup";
import { levelFromHistory, type History, type Level } from "./templates";
import type { WeightUnit } from "./units";

// Everything the strength screens remember for one account: lifting history (read from the server,
// with the last copy kept on the phone for offline use), equipment and level, the weight unit, saved
// routines, and the strength setup (plan or usual focus, and where they are in the plan). Everything
// but the history is kept on this phone only.

export type Prefs = {
  access: Access;
  level: Level | null;
  unit: WeightUnit | null;
  /** The setup questions' answers; null until they have been answered once. */
  setup: Setup | null;
  /** The plan session last started (see nextSessionIndex). */
  progress: PlanProgress | null;
};
export type Routine = { id: string; name: string; plan: Plan; savedAt: number };
/** An exercise the person created (not in the library), remembered for next time. */
export type CustomExercise = { name: string; measure: Measure };

type State = {
  userId: string | null;
  rows: LoggedRow[];
  history: History;
  workouts: PastWorkout[];
  loaded: boolean;
  prefs: Prefs;
  routines: Routine[];
  custom: CustomExercise[];
};

const DEFAULT_PREFS: Prefs = { access: "gym", level: null, unit: null, setup: null, progress: null };

// Read defensively: the saved copy may come from an older version of the app.
function readPrefs(key: string): Prefs {
  const raw = read<Partial<Record<keyof Prefs, unknown>>>(key, {});
  return {
    access: isAccess(raw.access) ? raw.access : DEFAULT_PREFS.access,
    level: raw.level === "new" || raw.level === "experienced" ? raw.level : null,
    unit: raw.unit === "kg" || raw.unit === "lb" ? raw.unit : null,
    setup: parseSetup(raw.setup),
    progress: parseProgress(raw.progress),
  };
}
let state: State = { userId: null, rows: [], history: new Map(), workouts: [], loaded: false, prefs: DEFAULT_PREFS, routines: [], custom: [] };
const listeners = new Set<() => void>();
const emit = (next: Partial<State>) => {
  state = { ...state, ...next };
  listeners.forEach((fn) => fn());
};

const keys = (uid: string) => ({
  rows: `squadsix.strength.lifts.v1.${uid}`,
  prefs: `squadsix.strength.prefs.v1.${uid}`,
  routines: `squadsix.strength.routines.v1.${uid}`,
  custom: `squadsix.strength.custom.v1.${uid}`,
});

function read<T>(key: string, fallback: T): T {
  try {
    const raw = Storage.getItemSync(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function load(userId: string) {
  if (state.userId === userId) return;
  const k = keys(userId);
  const rows = read<LoggedRow[]>(k.rows, []);
  // Called while rendering, so it sets the state without notifying (the caller reads it right after).
  state = { userId, rows, ...summarize(rows), loaded: false, prefs: readPrefs(k.prefs), routines: read<Routine[]>(k.routines, []), custom: read<CustomExercise[]>(k.custom, []) };
}

const HISTORY_ROWS = 600; // roughly the last 15–20 strength workouts

let refreshing: Promise<void> | null = null;

/** Reads the latest logged sets from the server. Offline, the copy saved on the phone is used. */
export function refreshLifts(): Promise<void> {
  const userId = state.userId;
  if (!userId) return Promise.resolve();
  refreshing ??= (async () => {
    try {
      const { data, error } = await supabase
        .from("strength_sets")
        .select("session_id, exercise, reps, duration_s, weight_kg, effective_at, workout_sessions!inner(state)")
        .is("deleted_at", null)
        .neq("workout_sessions.state", "abandoned") // discarded workouts aren't history
        .order("effective_at", { ascending: false })
        .limit(HISTORY_ROWS);
      if (error || state.userId !== userId) return;
      const rows: LoggedRow[] = data.map(({ session_id, exercise, reps, duration_s, weight_kg, effective_at }) => ({ session_id, exercise, reps, duration_s, weight_kg, effective_at }));
      Storage.setItemSync(keys(userId).rows, JSON.stringify(rows));
      emit({ rows, ...summarize(rows) });
    } catch {
      // Offline: keep what is saved on the phone.
    } finally {
      refreshing = null;
      if (state.userId === userId) emit({ loaded: true });
    }
  })();
  return refreshing;
}

const store = {
  subscribe(fn: () => void) {
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  },
  get: () => state,
};

/** The strength screens' data for this account; refreshes history from the server when first used. */
export function useStrength(userId: string) {
  load(userId);
  const s = useSyncExternalStore(store.subscribe, store.get);
  useEffect(() => {
    void refreshLifts();
  }, [userId]);
  const unit: WeightUnit = s.prefs.unit ?? (usesMiles(Intl.DateTimeFormat().resolvedOptions().locale) ? "lb" : "kg");
  const level: Level = s.prefs.level ?? levelFromHistory(s.workouts.length);
  return { ...s, unit, level };
}

export function savePrefs(patch: Partial<Prefs>) {
  if (!state.userId) return;
  const prefs = { ...state.prefs, ...patch };
  Storage.setItemSync(keys(state.userId).prefs, JSON.stringify(prefs));
  emit({ prefs });
}

/** Saves the setup questions' answers. A new setup starts its plan from the first session. */
export function saveSetup(setup: Setup, access: Access, level: Level) {
  savePrefs({ setup, access, level, progress: null });
}

/** Remembers that a plan session was started, so the next one comes up once it is logged. */
export function markPlanStarted(index: number) {
  savePrefs({ progress: { index, at: Date.now() } });
}

function writeRoutines(routines: Routine[]) {
  if (!state.userId) return;
  Storage.setItemSync(keys(state.userId).routines, JSON.stringify(routines));
  emit({ routines });
}

const MAX_ROUTINES = 30;

/** Saves (or, with the same name, replaces) a routine. Nothing in it is marked done. */
export function saveRoutine(name: string, plan: Plan): Routine {
  const clean = name.trim().slice(0, 60) || plan.title;
  const existing = state.routines.find((r) => r.name.toLowerCase() === clean.toLowerCase());
  const routine: Routine = { id: existing?.id ?? Crypto.randomUUID(), name: clean, plan: { ...plan, title: clean }, savedAt: Date.now() };
  writeRoutines([routine, ...state.routines.filter((r) => r.id !== routine.id)].slice(0, MAX_ROUTINES));
  return routine;
}

export function deleteRoutine(id: string) {
  writeRoutines(state.routines.filter((r) => r.id !== id));
}

/** Remembers an exercise the person created, so the picker offers it next time. */
export function rememberCustom(name: string, measure: Measure) {
  const clean = name.trim();
  if (!state.userId || !clean || exerciseByName(clean)) return;
  const custom = [{ name: clean, measure }, ...state.custom.filter((c) => c.name.toLowerCase() !== clean.toLowerCase())].slice(0, 100);
  Storage.setItemSync(keys(state.userId).custom, JSON.stringify(custom));
  emit({ custom });
}

/**
 * The person's own exercises for the picker: ones they created, plus any they logged by name before
 * (older workouts, another phone) that aren't in the library.
 */
export function ownExercises(s: Pick<State, "custom" | "workouts">): CustomExercise[] {
  const seen = new Set<string>();
  const out: CustomExercise[] = [];
  const add = (c: CustomExercise) => {
    const k = c.name.trim().toLowerCase();
    if (!k || seen.has(k) || exerciseByName(c.name)) return;
    seen.add(k);
    out.push(c);
  };
  s.custom.forEach(add);
  for (const w of s.workouts) for (const e of w.exercises) add({ name: e.name, measure: e.sets.some((x) => x.seconds != null) ? "time" : "reps" });
  return out;
}

export const newId = () => Crypto.randomUUID();
