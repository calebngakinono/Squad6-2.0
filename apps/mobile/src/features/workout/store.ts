import * as Crypto from "expo-crypto";
import Storage from "expo-sqlite/kv-store";
import { AppState } from "react-native";
import type { AttachedEvidence, WorkoutMetric, WorkoutScore } from "@squad-six/shared";
import { markDone, nextSet, setProblem, updateSet, type Plan, type SetPatch } from "@/features/strength/plan";
import { nextLine } from "@/features/strength/lines";
import { planOf } from "@/features/strength/session";
import { adjustRest, restLeft, startRest, type Rest } from "@/features/strength/rest";
import { cancelCue, scheduleCue } from "@/features/strength/cue";
import { liftsChanged } from "@/features/strength/store";
import { matchAndAttach } from "./evidence/attach";
import { startImportDetection } from "./import/store";
import { appleHealth, appleHealthAvailable, requestAppleHealth } from "./evidence/healthkit";
import { activeSeconds, canApply, nextEventTime, stateOf, type Activity, type EventKind, type LocalEvent } from "./machine";
import { drain, type Command, type SyncContext } from "./queue";
import {
  attachEvidence,
  createTransport,
  fetchEvidence,
  fetchOpenWorkout,
  fetchWorkoutMetrics,
  fetchWorkoutScore,
  fetchWorkoutsAwaitingEvidence,
} from "./transport";

// The live workout as the phone knows it, saved to on-device storage after every change so a killed
// app comes back exactly where it was. Commands sync to the server through the queue.

/** A logged set: reps, or seconds for a timed hold (durationS; absent in workouts saved by older builds). */
export type LocalSet = { id: string; exercise: string; reps: number | null; durationS?: number | null; weightKg: number | null; at: number; deleted: boolean };
/**
 * plan: the strength plan (exercises and planned sets), kept only on this phone. Only sets marked done
 * become LocalSets and reach the server. Absent for other activities and for workouts recovered from the
 * server, where the screen rebuilds it from the logged sets.
 */
export type LocalWorkout = {
  clientSessionId: string;
  activity: Activity;
  events: LocalEvent[];
  sets: LocalSet[];
  plan?: Plan | null;
  /** The gym rest timer after the last logged set. Phone only, never evidence or points. */
  rest?: Rest | null;
  /** The exercise in the plan the person is on: the last one they logged a set of, or went to. Phone only. */
  current?: string | null;
  /** Calisthenics: a strength workout with bodyweight exercises, shown by that name (server: activity_name). */
  variant?: WorkoutVariant;
};

export type WorkoutVariant = "calisthenics";

type Persisted = { workout: LocalWorkout | null; queue: Command[]; context: SyncContext };

export type WorkoutSnapshot = {
  ready: boolean;
  workout: LocalWorkout | null;
  pending: number;
  /** The last try didn't reach the server: what is pending waits on this phone. */
  offline: boolean;
  notice: string | null;
  /** The server's copy, once synced: its times and active_seconds are the official ones. */
  server: SyncContext["sessions"][string] | null;
  /** The server's measurements after the finish (e.g. from an attached watch record); null until read. */
  metrics: WorkoutMetric[] | null;
  health: HealthSnapshot;
  /** The server's scoring outcome after the finish; null while scoring is off or not available yet. */
  score: WorkoutScore | null;
};

/** Apple Health evidence for the finished workout. */
export type HealthSnapshot = {
  /** This phone has Apple Health. */
  available: boolean;
  /** The athlete turned the integration on (permission is only asked then). */
  connected: boolean;
  /** idle: not looked yet. none: no matching workout found (so far). closed: the server no longer takes evidence. */
  status: "idle" | "checking" | "attached" | "none" | "closed";
  attached: AttachedEvidence | null;
};

const EMPTY: Persisted = { workout: null, queue: [], context: { sessions: {}, sets: {} } };

let userId: string | null = null;
let data: Persisted = EMPTY;
let snapshot: WorkoutSnapshot = {
  ready: false,
  workout: null,
  pending: 0,
  offline: false,
  notice: null,
  server: null,
  metrics: null,
  health: { available: false, connected: false, status: "idle", attached: null },
  score: null,
};
let metrics: WorkoutMetric[] | null = null;
let score: WorkoutScore | null = null;
let healthStatus: HealthSnapshot["status"] = "idle";
let attached: AttachedEvidence | null = null;

const healthKey = () => `squadsix.health.apple.${userId}`;
const healthConnected = () => userId !== null && Storage.getItemSync(healthKey()) === "on";
const healthSnapshot = (): HealthSnapshot => ({
  available: appleHealthAvailable(),
  connected: healthConnected(),
  status: healthStatus,
  attached,
});
let syncing = false;
let offline = false;
let notice: string | null = null;
const listeners = new Set<() => void>();

const key = () => `squadsix.workout.v1.${userId}`;

function deviceId(): string {
  let id = Storage.getItemSync("squadsix.device_id");
  if (!id) {
    id = Crypto.randomUUID();
    Storage.setItemSync("squadsix.device_id", id);
  }
  return id;
}

function publish(save = true) {
  if (save && userId) Storage.setItemSync(key(), JSON.stringify(data));
  const w = data.workout;
  snapshot = {
    ready: userId !== null,
    workout: w,
    pending: data.queue.length,
    offline,
    notice,
    server: w ? (data.context.sessions[w.clientSessionId] ?? null) : null,
    metrics: w ? metrics : null,
    health: healthSnapshot(),
    score: w ? score : null,
  };
  listeners.forEach((fn) => fn());
}

export const workoutStore = {
  subscribe(fn: () => void) {
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  },
  getSnapshot: () => snapshot,
};

/** Load this account's saved workout; if there is none, ask the server for an open one (recovery). */
export async function hydrateWorkout(forUser: string) {
  if (userId !== forUser) {
    if (userId !== null) void cancelCue(); // another account was signed in: its "rest's up" cue goes
    userId = forUser;
    const raw = Storage.getItemSync(key());
    data = raw ? { ...EMPTY, ...(JSON.parse(raw) as Persisted) } : EMPTY;
    notice = null;
    resetResult();
    publish(false);
  }
  if (!data.workout) await adoptServerWorkout();
  void syncWorkout();
  void recheckRecentEvidence();
}

// Apple Health evidence ----------------------------------------------------------------------------
// After the finish, look in Apple Health for a workout recorded by a watch or another app at the same
// time and attach its summary. Only when the athlete has turned the integration on.

/** Look for a matching Apple Health workout for the finished workout on screen. */
export async function checkHealthEvidence() {
  const w = data.workout;
  const server = w ? data.context.sessions[w.clientSessionId] : null;
  if (!w || !server?.ended_at || stateOf(w.events) !== "finished") return;
  if (!appleHealthAvailable() || !healthConnected() || healthStatus === "checking" || healthStatus === "attached") return;
  const id = w.clientSessionId;
  healthStatus = "checking";
  publish(false);
  let next: HealthSnapshot["status"] = "none";
  try {
    const span = { start: Date.parse(server.started_at), end: Date.parse(server.ended_at) };
    const outcome = await matchAndAttach(span, appleHealth, (evidence) => attachEvidence(server.id, evidence));
    next = outcome.status === "retry" ? "none" : outcome.status;
    if (outcome.status === "attached") {
      // New evidence can raise the score, so read that back too.
      const [rows, fresh, rescored] = await Promise.all([fetchEvidence(server.id), fetchWorkoutMetrics(server.id), fetchWorkoutScore(server.id)]);
      if (data.workout?.clientSessionId !== id) return;
      attached = rows.find((r) => r.provider === "healthkit") ?? null;
      metrics = fresh;
      score = rescored;
    }
  } catch {
    next = "none"; // couldn't confirm: the next check tries again
  } finally {
    if (data.workout?.clientSessionId === id) {
      healthStatus = next;
      publish(false);
    }
  }
}

/**
 * Turn the Apple Health integration on (shows Apple's permission sheet once), then look for a match. False when the
 * sheet never got an answer (it can time out). What was allowed on it, iOS does not say.
 */
export async function connectAppleHealth(): Promise<boolean> {
  if (!userId || !appleHealthAvailable()) return false;
  if (!(await requestAppleHealth())) return false;
  Storage.setItemSync(healthKey(), "on");
  // From now on, workouts recorded by other apps are offered too (no need to start one here).
  startImportDetection(userId);
  healthStatus = "idle";
  publish(false);
  await checkHealthEvidence();
  return true;
}

let rechecking = false;

/** Watches can take days to sync: when the app opens, re-check workouts from the last 7 days. */
async function recheckRecentEvidence() {
  if (rechecking || !appleHealthAvailable() || !healthConnected()) return;
  rechecking = true;
  try {
    for (const s of await fetchWorkoutsAwaitingEvidence()) {
      await matchAndAttach({ start: s.start, end: s.end }, appleHealth, (evidence) => attachEvidence(s.id, evidence));
    }
  } catch {
    // Offline or Apple Health unavailable: the next app open tries again.
  } finally {
    rechecking = false;
  }
}

// The result ----------------------------------------------------------------------------------------
// After the finish has reached the server: read back its measurements and score, then look for a
// matching watch workout. (Live GPS and step tracking were removed on 2026-12-18: Squad Six's own
// workouts are Gym and Calisthenics; runs and other sports come in from Apple Health.)

function resetResult() {
  metrics = null;
  score = null;
  healthStatus = "idle";
  attached = null;
}

let loadingResult = false;

async function loadResult() {
  const w = data.workout;
  const server = w ? data.context.sessions[w.clientSessionId] : null;
  if (!w || !server || loadingResult || data.queue.length > 0 || stateOf(w.events) !== "finished") return;
  loadingResult = true;
  const id = w.clientSessionId;
  try {
    const [fresh, scored] = await Promise.all([fetchWorkoutMetrics(server.id), fetchWorkoutScore(server.id)]);
    if (data.workout?.clientSessionId !== id) return;
    metrics = fresh;
    score = scored;
    if (healthStatus === "idle") void checkHealthEvidence();
  } catch {
    // Offline: the next sync or app open tries again.
  } finally {
    loadingResult = false;
    publish(false);
  }
}

async function adoptServerWorkout() {
  const asked = userId;
  try {
    const open = await fetchOpenWorkout();
    // Another account can have signed in while this was on its way.
    if (!open || data.workout || userId !== asked) return;
    const { session, events, sets } = open;
    data = {
      workout: {
        clientSessionId: session.client_session_id,
        activity: session.activity as Activity,
        variant: session.activity_name === "Calisthenics" ? "calisthenics" : undefined,
        events: events.map((e) => ({ id: e.client_event_id, kind: e.kind as EventKind, at: Date.parse(e.effective_at) })),
        sets: sets.map((s) => ({
          id: s.client_set_id,
          exercise: s.exercise,
          reps: s.reps,
          durationS: s.duration_s,
          weightKg: s.weight_kg,
          at: Date.parse(s.effective_at),
          deleted: s.deleted_at !== null,
        })),
      },
      queue: [],
      context: {
        sessions: { [session.client_session_id]: session },
        sets: Object.fromEntries(sets.map((s) => [s.client_set_id, s.id])),
      },
    };
    publish();
  } catch {
    // Offline: nothing to recover right now; the next hydrate tries again.
  }
}

function enqueue(cmd: Command) {
  data = { ...data, queue: [...data.queue, cmd] };
  publish();
  void syncWorkout();
}

/** Starts the timer now, with the plan the person chose (nothing in it is done yet). */
export function startWorkout(activity: Activity, plan: Plan | null = null, options: { variant?: WorkoutVariant } = {}): boolean {
  if (data.workout && !["finished", "cancelled"].includes(stateOf(data.workout.events))) return false;
  const id = Crypto.randomUUID();
  const at = Date.now();
  notice = null;
  resetResult();
  const fresh = plan ? { ...plan, items: plan.items.map((i) => ({ ...i, sets: i.sets.map((s) => ({ ...s, doneId: null })) })) } : null;
  data = {
    ...data,
    workout: {
      clientSessionId: id, activity, events: [{ id, kind: "start", at }], sets: [], plan: fresh, variant: options.variant,
    },
  };
  enqueue({ type: "start", id, clientSessionId: id, activity, at, ...(options.variant ? { variant: options.variant } : {}) });
  return true;
}

export function transitionWorkout(kind: Exclude<EventKind, "start">) {
  const w = data.workout;
  if (!w || !canApply(w.events, kind)) return;
  const event: LocalEvent = { id: Crypto.randomUUID(), kind, at: nextEventTime(w.events, Date.now()) };
  // A pause, finish or discard ends the gym rest timer.
  data = { ...data, workout: { ...w, events: [...w.events, event], rest: kind === "resume" ? (w.rest ?? null) : null } };
  enqueue({ type: "transition", id: event.id, clientSessionId: w.clientSessionId, kind, at: event.at });
  refreshRestCue();
}

// Gym rest timer ------------------------------------------------------------------------------------
// Starts when a set is logged, from that exercise's rest. Wall-clock times, saved with the workout, so
// it is right after the app was closed. A lock-screen cue is scheduled for its end while the workout runs.

function withRest(w: LocalWorkout, rest: Rest | null): LocalWorkout {
  return { ...w, rest };
}

/** Schedules (or cancels) the "rest's up" cue to match the workout's rest now. */
export function refreshRestCue() {
  const w = data.workout;
  const rest = w?.rest;
  if (!w || !rest || stateOf(w.events) !== "active") {
    void cancelCue();
    return;
  }
  const left = restLeft(rest, Date.now());
  const next = nextSet(currentPlan(w), w.current);
  const body = next ? nextLine(next) : "Every planned set is done.";
  void scheduleCue(left, "Rest's up", body);
}

/** Longer or shorter rest (the −15 / +15 buttons). */
export function adjustWorkoutRest(bySeconds: number) {
  const w = data.workout;
  if (!isOpen(w) || !w.rest) return;
  data = { ...data, workout: withRest(w, adjustRest(w.rest, bySeconds, Date.now())) };
  publish();
  refreshRestCue();
}

/** Ends the rest now (Skip). */
export function skipWorkoutRest() {
  const w = data.workout;
  if (!isOpen(w) || !w.rest) return;
  data = { ...data, workout: withRest(w, null) };
  publish();
  refreshRestCue();
}

/** Clears a rest that has run out (so nothing keeps ticking). Only that rest: a newer one stays. */
export function endRestIfOver(startedAt: number) {
  const w = data.workout;
  if (!w?.rest || w.rest.startedAt !== startedAt || restLeft(w.rest, Date.now()) > 0) return;
  data = { ...data, workout: withRest(w, null) };
  publish();
  refreshRestCue();
}

// Strength plan ------------------------------------------------------------------------------------
// The plan is edited freely while the workout is open. Marking a set done is what logs it: the set gets
// the time of that tap (the live-set-log evidence, docs/scoring-proposal.md §1.2.1). Planned numbers
// never count on their own.

/** Going on, or paused. */
export const isOpen = (w: LocalWorkout | null): w is LocalWorkout => w !== null && ["active", "paused"].includes(stateOf(w.events));

/** The open workout's plan, with any sets logged outside it (recovered from the server) added in. */
export const currentPlan = (w: LocalWorkout) => planOf(w.plan, w.sets.map((s) => ({ ...s, durationS: s.durationS ?? null })));

/** Saves an edit to the plan (add, remove, swap, reorder, change planned numbers). Logs nothing. */
export function updatePlan(fn: (plan: Plan) => Plan) {
  const w = data.workout;
  if (!isOpen(w)) return;
  data = { ...data, workout: { ...w, plan: fn(currentPlan(w)) } };
  publish();
}

/** Goes to an exercise: its sets come next, and after them the first one not done. Logs nothing. */
export function goToExercise(itemId: string) {
  const w = data.workout;
  if (!isOpen(w)) return;
  data = { ...data, workout: { ...w, current: itemId } };
  publish();
  refreshRestCue();
}

/** The exercise the next set belongs to. */
export function exerciseNow(): string | null {
  const w = data.workout;
  return isOpen(w) ? (nextSet(currentPlan(w), w.current)?.item.id ?? null) : null;
}

function findSet(plan: Plan, itemId: string, setId: string) {
  const item = plan.items.find((i) => i.id === itemId);
  const set = item?.sets.find((s) => s.id === setId);
  return item && set ? { item, set } : null;
}

/** Marks a planned set done: logs it now with the numbers on screen. Returns why it couldn't, if it couldn't. */
export function completeSet(itemId: string, setId: string): string | null {
  const w = data.workout;
  if (!isOpen(w)) return "This workout is closed.";
  const plan = currentPlan(w);
  const found = findSet(plan, itemId, setId);
  if (!found || found.set.doneId) return null;
  const { item, set } = found;
  const problem = setProblem(item, set);
  if (problem) return problem;
  const logged: LocalSet = {
    id: Crypto.randomUUID(),
    exercise: item.name.trim(),
    reps: item.measure === "reps" ? set.reps : null,
    durationS: item.measure === "time" ? set.seconds : null,
    weightKg: item.loaded ? set.weightKg : null,
    at: Date.now(),
    deleted: false,
  };
  const more = item.sets.some((s) => s.id !== setId && !s.doneId) || plan.items.some((i) => i.id !== itemId && i.sets.some((s) => !s.doneId));
  // Rest starts with the set just logged, unless nothing is left to do.
  const rest = more ? startRest(item.id, item.restS, logged.at) : null;
  data = { ...data, workout: { ...w, sets: [...w.sets, logged], plan: markDone(plan, itemId, setId, logged.id), current: itemId, rest } };
  refreshRestCue();
  enqueue({
    type: "log_set",
    id: logged.id,
    clientSessionId: w.clientSessionId,
    exercise: logged.exercise,
    reps: logged.reps,
    durationS: logged.durationS,
    weightKg: logged.weightKg,
    at: logged.at,
  });
  return null;
}

/** Undoes a done set: the logged set is removed (also on the server) and the set goes back to planned. A rest after this exercise ends too. */
export function undoSet(itemId: string, setId: string) {
  const w = data.workout;
  if (!isOpen(w)) return;
  const plan = currentPlan(w);
  const doneId = findSet(plan, itemId, setId)?.set.doneId;
  if (!doneId) return;
  data = {
    ...data,
    workout: { ...w, sets: w.sets.map((s) => (s.id === doneId ? { ...s, deleted: true } : s)), plan: markDone(plan, itemId, setId, null), rest: w.rest?.itemId === itemId ? null : w.rest },
  };
  refreshRestCue();
  enqueue({ type: "delete_set", id: Crypto.randomUUID(), clientSessionId: w.clientSessionId, setId: doneId });
}

/**
 * Changes a set's numbers. For a set already done this corrects the logged set too, keeping the time it
 * was logged (so a fix never looks like a new set). Returns why not, if the new numbers aren't valid.
 */
export function editSet(itemId: string, setId: string, patch: SetPatch): string | null {
  const w = data.workout;
  if (!isOpen(w)) return "This workout is closed.";
  const plan = updateSet(currentPlan(w), itemId, setId, patch);
  const found = findSet(plan, itemId, setId);
  if (!found) return null;
  const { item, set } = found;
  if (!set.doneId) {
    data = { ...data, workout: { ...w, plan } };
    publish();
    return null;
  }
  const problem = setProblem(item, set);
  if (problem) return problem;
  const fixed = { reps: item.measure === "reps" ? set.reps : null, durationS: item.measure === "time" ? set.seconds : null, weightKg: item.loaded ? set.weightKg : null };
  data = { ...data, workout: { ...w, plan, sets: w.sets.map((s) => (s.id === set.doneId ? { ...s, ...fixed } : s)) } };
  enqueue({ type: "update_set", id: Crypto.randomUUID(), clientSessionId: w.clientSessionId, setId: set.doneId, exercise: item.name.trim(), ...fixed });
  return null;
}

/** Forget a finished or cancelled workout once its commands have reached the server. */
export function clearFinishedWorkout() {
  const w = data.workout;
  if (!w || data.queue.length > 0 || !["finished", "cancelled"].includes(stateOf(w.events))) return;
  void cancelCue();
  resetResult();
  data = EMPTY;
  notice = null;
  publish();
}

const MESSAGES: Record<string, string> = {
  active_workout_exists: "You already had a workout open, so we brought it back.",
  timezone_required: "Set your home time zone before starting a workout.",
  invalid_transition: "That change was already made on another device.",
  workout_not_found: "This workout no longer exists on the server.",
  set_window_closed: "Sets can't be changed after the workout is closed.",
};

export async function syncWorkout() {
  if (syncing || !userId) return;
  if (data.queue.length === 0) {
    if (metrics === null) void loadResult();
    return;
  }
  syncing = true;
  const sent = data.queue;
  try {
    const result = await drain(sent, data.context, createTransport(deviceId()));
    offline = result.remaining.length > 0;
    // Keep commands added while we were sending.
    data = { ...data, queue: [...result.remaining, ...data.queue.slice(sent.length)], context: result.context };
    if (sent.some((c) => c.type === "log_set" || c.type === "delete_set" || c.type === "update_set" || c.type === "transition")) liftsChanged();
    if (result.rejected.length > 0) {
      const code = result.rejected[0].code;
      notice = MESSAGES[code] ?? "Some changes couldn't be saved.";
      if (code === "active_workout_exists" || code === "workout_not_found") {
        // Our local workout never existed on the server: replace it with the server's truth.
        resetResult();
        data = { ...EMPTY, context: data.context };
        await adoptServerWorkout();
      } else {
        await reloadEventsFromServer();
      }
    }
  } finally {
    syncing = false;
    publish();
  }
  if (offline) scheduleRetry();
  else if (data.queue.length > 0) void syncWorkout();
  else void loadResult();
}

// After a refusal, rebuild the local timeline from the server's event log (the authority).
async function reloadEventsFromServer() {
  const open = await fetchOpenWorkout().catch(() => null);
  if (open && data.workout && open.session.client_session_id === data.workout.clientSessionId && data.queue.length === 0) {
    data = {
      ...data,
      workout: {
        ...data.workout,
        events: open.events.map((e) => ({ id: e.client_event_id, kind: e.kind as EventKind, at: Date.parse(e.effective_at) })),
      },
      context: { ...data.context, sessions: { ...data.context.sessions, [open.session.client_session_id]: open.session } },
    };
  }
}

let retryTimer: ReturnType<typeof setTimeout> | null = null;
function scheduleRetry() {
  if (retryTimer) return;
  retryTimer = setTimeout(() => {
    retryTimer = null;
    void syncWorkout();
  }, 15_000);
}

AppState.addEventListener("change", (s) => {
  if (s === "active") void syncWorkout();
});

export const liveSeconds = (w: LocalWorkout, now: number) => activeSeconds(w.events, now);
