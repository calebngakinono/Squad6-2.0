import Storage from "expo-sqlite/kv-store";
import { AppState } from "react-native";
import { useSyncExternalStore } from "react";
import { supabase } from "@/lib/supabase";
import { notifyNow } from "@/lib/notifications";
import { cachedPrefs, quietNow } from "@/features/notifications/prefs";
import { toEvidence, summarizeHeartRate, type Span } from "../evidence/match";
import { appleHealth, appleHealthAvailable, watchWorkouts, workoutsSince } from "../evidence/healthkit";
import { fetchWorkoutScore } from "../transport";
import { findCandidates, IMPORT_WINDOW_MS, sameSession, sourceLabel, type Candidate } from "./candidates";

// Workouts from other apps (Ladder, Apple Fitness, a watch) found in Apple Health, waiting for the
// athlete to add or dismiss them. Detection uses an anchored query, so each check sees only what changed
// since the last one; iOS can wake the app for new workouts (background delivery), and the app checks
// again every time it opens, so a workout is found even if iOS never woke it. Kept per account on the
// phone: what is waiting, what was already handled (never asked twice), and the query anchor.

type Handled = "imported" | "recorded" | "dismissed";
type State = { anchor: string | null; pending: Candidate[]; handled: Record<string, Handled>; notified: string[] };
const EMPTY: State = { anchor: null, pending: [], handled: {}, notified: [] };

const key = (uid: string) => `squadsix.imports.v1.${uid}`;
let loaded: { uid: string; state: State } | null = null;
const listeners = new Set<() => void>();

function read(uid: string): State {
  if (loaded?.uid === uid) return loaded.state;
  let state = EMPTY;
  try {
    const raw = Storage.getItemSync(key(uid));
    if (raw) state = { ...EMPTY, ...(JSON.parse(raw) as Partial<State>) };
  } catch {
    state = EMPTY;
  }
  loaded = { uid, state };
  return state;
}

function write(uid: string, state: State) {
  // Keep the memory of handled records bounded: a week of them is enough (older ones can't be added).
  const cutoff = Date.now() - IMPORT_WINDOW_MS - 24 * 60 * 60 * 1000;
  const pending = state.pending.filter((c) => c.end > cutoff);
  loaded = { uid, state: { ...state, pending, notified: state.notified.slice(-200) } };
  Storage.setItemSync(key(uid), JSON.stringify(loaded.state));
  listeners.forEach((fn) => fn());
}

/** Whether this account turned on Apple Health in Squad Six (permission is only asked then). */
export const appleHealthOn = (uid: string) => appleHealthAvailable() && Storage.getItemSync(`squadsix.health.apple.${uid}`) === "on";

/** My workouts of the last week, to skip records that are the same session (the server checks too). */
async function myRecentSpans(uid: string): Promise<Span[]> {
  const since = new Date(Date.now() - IMPORT_WINDOW_MS - 24 * 60 * 60 * 1000).toISOString();
  const { data, error } = await supabase
    .from("workout_sessions")
    .select("started_at, ended_at, state")
    .eq("user_id", uid)
    .gte("started_at", since)
    .not("state", "in", "(abandoned,expired)");
  if (error) throw error;
  return (data ?? []).map((s) => ({ start: Date.parse(s.started_at), end: s.ended_at ? Date.parse(s.ended_at) : Date.now() }));
}

let running: Promise<void> | null = null;

/** Looks in Apple Health for new and deleted workouts. Safe to call often: one check runs at a time. */
export function syncImports(uid: string): Promise<void> {
  if (!appleHealthOn(uid)) return Promise.resolve();
  running ??= (async () => {
    try {
      const state = read(uid);
      const since = new Date(Date.now() - IMPORT_WINDOW_MS);
      const changes = await workoutsSince(state.anchor, since);
      // Deleted in Apple Health: withdraw what came from them (the server only touches my own, recent ones).
      if (changes.deleted.length > 0) {
        await supabase.rpc("health_records_removed", { record_ids: changes.deleted.slice(0, 200) }).then(() => {}, () => {});
      }
      const mine = await myRecentSpans(uid).catch(() => [] as Span[]);
      const handled = new Set([...Object.keys(state.handled), ...state.pending.map((p) => p.id)]);
      const fresh = findCandidates(changes.workouts, { handled, mine, now: Date.now() });
      const gone = new Set(changes.deleted);
      // Waiting ones leave the list when deleted in Apple Health or when the same session is now in Squad Six.
      const pending = [...fresh, ...state.pending.filter((p) => !gone.has(p.id) && !mine.some((m) => sameSession(m, p)))];
      write(uid, { ...state, anchor: changes.anchor, pending });
      for (const c of fresh) await announce(uid, c);
    } catch {
      // Apple Health unreadable or offline: the anchor is unchanged, so the next check sees the same changes.
    } finally {
      running = null;
    }
  })();
  return running;
}

/** A new workout was found: add it (if the person chose that) or ask, with a notification when allowed. */
async function announce(uid: string, c: Candidate) {
  const state = read(uid);
  if (state.notified.includes(c.id)) return;
  write(uid, { ...state, notified: [...state.notified, c.id] });
  const prefs = cachedPrefs(uid);
  const minutes = Math.round((c.end - c.start) / 60_000);
  if (prefs.auto_import) {
    const result = await importCandidate(uid, c).catch(() => null);
    if (!result || result.status !== "imported" || quietNow(prefs, null)) return;
    await notifyNow({
      id: `import-${c.id}`,
      title: result.points > 0 ? `Workout added: +${result.points} points` : "Workout added",
      body: `${c.title}, ${minutes} min from ${sourceLabel(c)}.${result.points > 0 ? "" : " It counts toward your weekly goal."}`,
      url: `/past-workout/${result.sessionId}`,
    });
    return;
  }
  if (!prefs.workout_detection || quietNow(prefs, null)) return;
  await notifyNow({
    id: `detect-${c.id}`,
    title: "Workout detected",
    body: `${c.title}, ${minutes} min from ${sourceLabel(c)}. Add it to Squad Six?`,
    url: `/import-workout?id=${encodeURIComponent(c.id)}`,
  });
}

export type ImportResult = { sessionId: string; status: "imported" | "already_recorded"; points: number };

/**
 * Adds a detected workout: reads its heart rate from Apple Health, sends the summary, and returns the
 * workout (new, or the one already in Squad Six) with the points it earned (0 while unverified or
 * when scoring is off).
 */
export async function importCandidate(uid: string, c: Candidate): Promise<ImportResult> {
  const samples = await appleHealth.heartRate({ start: c.start, end: c.end }).catch(() => []);
  const evidence = toEvidence(c, summarizeHeartRate(samples, { start: c.start, end: c.end }));
  const { data, error } = await supabase.rpc("import_health_workout", { evidence, activity: c.squadActivity });
  if (error) throw error;
  const row = (data as { session_id: string; status: string }[] | null)?.[0];
  if (!row) throw new Error("import_failed");
  const status = row.status === "already_recorded" ? "already_recorded" : "imported";
  const state = read(uid);
  write(uid, { ...state, pending: state.pending.filter((p) => p.id !== c.id), handled: { ...state.handled, [c.id]: status === "imported" ? "imported" : "recorded" } });
  const score = await fetchWorkoutScore(row.session_id).catch(() => null);
  return { sessionId: row.session_id, status, points: score?.status === "accepted" ? score.total : 0 };
}

/** "Not mine": never asked about again. */
export function dismissCandidate(uid: string, id: string) {
  const state = read(uid);
  write(uid, { ...state, pending: state.pending.filter((p) => p.id !== id), handled: { ...state.handled, [id]: "dismissed" } });
}

export function findPending(uid: string, id: string): Candidate | undefined {
  return read(uid).pending.find((p) => p.id === id);
}

export function usePendingImports(uid: string): Candidate[] {
  read(uid);
  return useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    () => (loaded?.uid === uid ? loaded.state.pending : EMPTY.pending),
  );
}

let stop: (() => void) | null = null;
let watching: string | null = null;

/**
 * Starts detection for this account: Apple Health change notifications (also in the background) and a
 * check every time the app comes to the front. Call at launch once signed in; calling again is harmless.
 */
export function startImportDetection(uid: string) {
  if (watching === uid || !appleHealthOn(uid)) return;
  stop?.();
  watching = uid;
  const unwatch = watchWorkouts(() => void syncImports(uid));
  const app = AppState.addEventListener("change", (s) => {
    if (s === "active") void syncImports(uid);
  });
  stop = () => {
    unwatch();
    app.remove();
    watching = null;
  };
  void syncImports(uid);
}

export function stopImportDetection() {
  stop?.();
  stop = null;
}
