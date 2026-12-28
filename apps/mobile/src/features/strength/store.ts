import * as Crypto from "expo-crypto";
import { useUnitSystem, weightUnitFor } from "@/features/settings/units";
import Storage from "expo-sqlite/kv-store";
import { useEffect, useSyncExternalStore } from "react";
import { supabase } from "@/lib/supabase";
import { readAllRows, summarize, type LoggedRow, type PastWorkout } from "./history";
import { exerciseByName, kitFor, type Access, type BodyweightEquipment, type Measure, type Method } from "./library";
import type { Plan } from "./plan";
import { DEFAULT_PREFS, localCopy, readLocalPrefs, syncDecision, withoutPain, withoutSwap, withPain, withSwap, type Prefs } from "./prefs";
import { fetchServerPrefs, pushServerPrefs } from "./prefs-api";
import { planFinishes, sameSessions, type Setup } from "./setup";
import { levelFromHistory, type History, type Level } from "./templates";
import type { WeightUnit } from "./units";

// Everything the strength screens remember for one account: lifting history (read from the server,
// with the last copy kept on the phone for offline use), the preferences (equipment, level, weight unit,
// the strength setup and where they are in the plan: on the phone first, copied to the account), and
// saved routines and custom exercises (on this phone only).

export type { Prefs } from "./prefs";
export type Routine = { id: string; name: string; plan: Plan; savedAt: number };
/** An exercise the person created (not in the library), remembered for next time. */
export type CustomExercise = { name: string; measure: Measure };

type State = {
  userId: string | null;
  rows: LoggedRow[];
  /** Whether `rows` holds every set ever logged, and not only the latest. */
  complete: boolean;
  history: History;
  workouts: PastWorkout[];
  loaded: boolean;
  prefs: Prefs;
  /** When the preferences last changed (ms), on this phone or, after a sync, on the account. */
  prefsAt: number;
  routines: Routine[];
  custom: CustomExercise[];
  /**
   * When each recent gym workout finished (ms), however it was recorded: live with sets, live without
   * ticking sets, or added from Apple Health. Each one moves a weekly plan on (see nextSessionIndex).
   */
  finishes: number[];
};

let state: State = { userId: null, rows: [], complete: false, history: new Map(), workouts: [], loaded: false, prefs: DEFAULT_PREFS, prefsAt: 0, routines: [], custom: [], finishes: [] };

/** The saved training method: decides the exercises offered and whether a workout is named Calisthenics. */
export const trainingMethod = () => state.prefs.method;
const listeners = new Set<() => void>();
const emit = (next: Partial<State>) => {
  state = { ...state, ...next };
  listeners.forEach((fn) => fn());
};

const keys = (uid: string) => ({
  rows: `squadsix.strength.lifts.v1.${uid}`,
  complete: `squadsix.strength.lifts.complete.v1.${uid}`,
  prefs: `squadsix.strength.prefs.v1.${uid}`,
  routines: `squadsix.strength.routines.v1.${uid}`,
  custom: `squadsix.strength.custom.v1.${uid}`,
  finishes: `squadsix.strength.finishes.v1.${uid}`,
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
  const local = readLocalPrefs(read<unknown>(k.prefs, null));
  state = { userId, rows, complete: read<boolean>(k.complete, false), ...summarize(rows), loaded: false, prefs: local.prefs, prefsAt: local.at, routines: read<Routine[]>(k.routines, []), custom: read<CustomExercise[]>(k.custom, []), finishes: read<number[]>(k.finishes, []) };
}

/** Sets read at once, about 20 gym workouts. The server never sends more than 1,000 (max_rows), whatever is asked for. */
const PAGE = 500;
/** How far back finished gym workouts are read for the weekly plan's place. */
const FINISHES_DAYS = 60;

let refreshing: Promise<void> | null = null;
// Every gym screen asks for a refresh when it opens. One read every 30 seconds is plenty, unless a
// workout's sets just reached the server (liftsChanged), which makes the next ask read again.
const FRESH_MS = 30_000;
let refreshedAt = 0;

/** The server has new or removed sets: the next refresh reads them. */
export function liftsChanged() {
  refreshedAt = 0;
}

/** Logged sets, newest first: the latest ones, or those from this time back. */
async function readSets(from?: string): Promise<LoggedRow[]> {
  const latest = supabase
    .from("strength_sets")
    .select("id, session_id, exercise, reps, duration_s, weight_kg, effective_at, workout_sessions!inner(state)")
    .is("deleted_at", null)
    .neq("workout_sessions.state", "abandoned"); // discarded workouts aren't history
  const { data, error } = await (from ? latest.lte("effective_at", from) : latest)
    .order("effective_at", { ascending: false })
    .order("id")
    .limit(PAGE);
  if (error) throw error;
  return data.map(({ id, session_id, exercise, reps, duration_s, weight_kg, effective_at }) => ({ id, session_id, exercise, reps, duration_s, weight_kg, effective_at }));
}

/**
 * Reads the logged sets from the server: the latest every time, and all the older ones once, because a best is only a
 * best among all of them. They stay on the phone, which is also what is used offline.
 */
export function refreshLifts(): Promise<void> {
  const userId = state.userId;
  if (!userId) return Promise.resolve();
  if (!refreshing && state.loaded && Date.now() - refreshedAt < FRESH_MS) return Promise.resolve();
  refreshing ??= (async () => {
    try {
      const rows = await readAllRows(readSets, PAGE, state.complete ? state.rows : null, (some) => {
        // The latest are enough for "last time". A copy that goes further back is better, though.
        if (state.userId === userId && some.length >= state.rows.length) emit({ rows: some, ...summarize(some) });
      });
      if (state.userId !== userId) return;
      Storage.setItemSync(keys(userId).rows, JSON.stringify(rows));
      Storage.setItemSync(keys(userId).complete, "true");
      refreshedAt = Date.now();
      const summary = summarize(rows);
      // Finished gym workouts of the last few weeks, also those without logged sets (Apple Health imports).
      const sessions = await supabase
        .from("workout_sessions")
        .select("id, ended_at, active_seconds")
        .eq("activity", "strength")
        .neq("state", "abandoned")
        .not("ended_at", "is", null)
        .gte("ended_at", new Date(Date.now() - FINISHES_DAYS * 86_400_000).toISOString())
        .order("ended_at", { ascending: false })
        .limit(200);
      if (state.userId !== userId) return;
      const finishes = sessions.error ? state.finishes : planFinishes(sessions.data, new Set(summary.workouts.map((w) => w.sessionId)));
      Storage.setItemSync(keys(userId).finishes, JSON.stringify(finishes));
      emit({ rows, complete: true, ...summary, finishes });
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
    void syncPrefs();
  }, [userId]);
  // The app-wide Units setting (Settings > Units) decides; prefs.unit is kept only for older copies.
  const unit: WeightUnit = weightUnitFor(useUnitSystem());
  const level: Level = s.prefs.level ?? levelFromHistory(s.workouts.length);
  return { ...s, unit, level, kit: kitFor(s.prefs) };
}

function writePrefs(userId: string, prefs: Prefs, at: number) {
  Storage.setItemSync(keys(userId).prefs, JSON.stringify(localCopy(prefs, at)));
  emit({ prefs, prefsAt: at });
}

// One request to the account at a time, in order, so an older copy never lands after a newer one.
let accountQueue: Promise<void> = Promise.resolve();
const queue = (job: () => Promise<void>) => {
  accountQueue = accountQueue.then(job).catch(() => {
    // Offline or the server said no: the phone's copy stands, and the next save or visit tries again.
  });
  return accountQueue;
};
let syncedFor: string | null = null;

/** Sends the phone's current preferences to the account. */
const pushPrefs = (userId: string) =>
  queue(async () => {
    if (state.userId === userId) await pushServerPrefs(userId, state.prefs, state.prefsAt);
  });

/**
 * Brings the phone's preferences and the account's copy together, once per account per app run (until it
 * succeeds): the newer one wins. Never blocks the screens, which show the phone's copy meanwhile.
 */
export function syncPrefs(): Promise<void> {
  const userId = state.userId;
  if (!userId || syncedFor === userId) return Promise.resolve();
  return queue(async () => {
    const server = await fetchServerPrefs(userId);
    if (state.userId !== userId) return;
    const decision = syncDecision({ prefs: state.prefs, at: state.prefsAt }, server);
    if (decision === "pull" && server) writePrefs(userId, server.prefs, server.at);
    if (decision === "push") await pushServerPrefs(userId, state.prefs, state.prefsAt);
    syncedFor = userId;
  });
}

export function savePrefs(patch: Partial<Prefs>) {
  const userId = state.userId;
  if (!userId) return;
  // Always later than the copy it replaces, even if this phone's clock is behind the one that saved it.
  writePrefs(userId, { ...state.prefs, ...patch }, Math.max(Date.now(), state.prefsAt + 1));
  void pushPrefs(userId);
}

/** Saves the setup questions' answers. A new setup starts its plan from the first session, counting gym workouts from now. */
export function saveSetup(setup: Setup, level: Level, training: { method: Method; access?: Access; equipment?: BodyweightEquipment[] }) {
  const { setup: before, method, progress } = state.prefs;
  // Changing the minutes or the goal doesn't send anyone back to the first session of the week.
  const same = before !== null && progress !== null && sameSessions({ method, setup: before }, { method: training.method, setup });
  savePrefs({
    setup,
    level,
    method: training.method,
    // Bodyweight keeps the gym's equipment answer for when they switch back; Gym keeps the bodyweight pieces.
    ...(training.access ? { access: training.access } : {}),
    ...(training.equipment ? { equipment: training.equipment } : {}),
    progress: same ? progress : { index: 0, at: Date.now() },
  });
}

/** Leaves an exercise out of the program because it hurt (it can be put back from the program screen). */
export function markPain(exerciseId: string) {
  savePrefs({ overrides: withPain(state.prefs.overrides, exerciseId, Date.now()) });
}

export function clearPain(exerciseId: string) {
  savePrefs({ overrides: withoutPain(state.prefs.overrides, exerciseId) });
}

/** Always uses `to` instead of `from` in the program. */
export function alwaysSwap(from: string, to: string) {
  savePrefs({ overrides: withSwap(state.prefs.overrides, from, to) });
}

export function clearSwap(from: string) {
  savePrefs({ overrides: withoutSwap(state.prefs.overrides, from) });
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
