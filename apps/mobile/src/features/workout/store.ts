import * as Crypto from "expo-crypto";
import { prefersMiles } from "@/features/settings/units";
import Storage from "expo-sqlite/kv-store";
import { AppState } from "react-native";
import type { AttachedEvidence, WorkoutMetric, WorkoutScore } from "@squad-six/shared";
import { markDone, setProblem, updateSet, type Plan, type PlanSet } from "@/features/strength/plan";
import { planOf } from "@/features/strength/session";
import { advance, skip, type GuidePlan, type Mark } from "@/features/guide/model";
import { adjustRest, restLeft, startRest, type Rest } from "@/features/strength/rest";
import { cancelRestCue, scheduleRestCue } from "@/features/strength/rest-cue";
import { liftsChanged } from "@/features/strength/store";
import { cancelCues, cueNow, scheduleCues } from "@/features/guide/cues";
import { matchAndAttach } from "./evidence/attach";
import { startImportDetection } from "./import/store";
import { appleHealth, appleHealthAvailable, requestAppleHealth } from "./evidence/healthkit";
import { activeSeconds, activityInfo, canApply, nextEventTime, stateOf, type Activity, type EventKind, type LocalEvent } from "./machine";
import { drain, type Command, type SyncContext } from "./queue";
import { PLACES, usesGps } from "./session-setup";
import {
  collectSteps,
  onTrackPoints,
  startLocation,
  startSteps,
  stopLocation,
  stopSteps,
  trackingStore,
  type SensorStatus,
} from "./tracking/device";
import { activeIntervals, addPoint, emptyTotals, maxSpeedFor, summarizeTrack, type TrackTotals } from "./tracking/track";
import { hasPendingTracking, uploadTracking } from "./tracking/upload";
import {
  attachEvidence,
  createTransport,
  fetchEvidence,
  fetchOpenWorkout,
  fetchWorkoutMetrics,
  fetchWorkoutScore,
  fetchWorkoutsAwaitingEvidence,
  trackingApi,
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
  /** A guided plan (runs, rides, HIIT, yoga…) and where each reached step began. Phone only, never evidence. */
  guide?: { plan: GuidePlan; marks: Mark[] } | null;
  /** The gym rest timer after the last logged set. Phone only, never evidence or points. */
  rest?: Rest | null;
  /** Indoors (treadmill, trainer): the phone records no GPS. Absent means outdoors. */
  indoor?: boolean;
  /** A pace goal in seconds per km, shown against the average pace. Phone only, never evidence. */
  paceGoalS?: number | null;
  /** Calisthenics: a strength workout with bodyweight exercises, shown by that name (server: activity_name). */
  variant?: WorkoutVariant;
};

export type WorkoutVariant = "calisthenics";

type Persisted = { workout: LocalWorkout | null; queue: Command[]; context: SyncContext };

export type WorkoutSnapshot = {
  ready: boolean;
  workout: LocalWorkout | null;
  pending: number;
  syncing: boolean;
  notice: string | null;
  /** The server's copy, once synced: its times and active_seconds are the official ones. */
  server: SyncContext["sessions"][string] | null;
  tracking: TrackingSnapshot;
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

/** What the phone's sensors have measured so far. Live values only: the official ones are `metrics`. */
export type TrackingSnapshot = {
  gps: SensorStatus;
  motion: SensorStatus;
  /** Measured by this phone's GPS during this workout; null when GPS isn't recording anything. */
  distanceM: number | null;
  /** Counted by this phone; null when the step counter isn't available. */
  steps: number | null;
  /** Measurements are still waiting on the phone to be uploaded. */
  pending: boolean;
  /** Computed by the server after the finish, once every measurement has arrived. */
  metrics: WorkoutMetric[] | null;
};

const EMPTY: Persisted = { workout: null, queue: [], context: { sessions: {}, sets: {} } };

let userId: string | null = null;
let data: Persisted = EMPTY;
const NO_TRACKING: TrackingSnapshot = { gps: "off", motion: "off", distanceM: null, steps: null, pending: false, metrics: null };
let snapshot: WorkoutSnapshot = {
  ready: false,
  workout: null,
  pending: 0,
  syncing: false,
  notice: null,
  server: null,
  tracking: NO_TRACKING,
  health: { available: false, connected: false, status: "idle", attached: null },
  score: null,
};
let gps: SensorStatus = "off";
let motion: SensorStatus = "off";
let totals: TrackTotals = emptyTotals();
let stepTotal = 0;
let trackingPending = false;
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
    syncing,
    notice,
    server: w ? (data.context.sessions[w.clientSessionId] ?? null) : null,
    tracking: w
      ? {
          gps,
          motion,
          distanceM: usesGps(w.activity, w.indoor) && (gps === "on" || totals.goodPoints > 0) ? totals.distanceM : null,
          steps: activityInfo(w.activity).steps && (motion === "on" || stepTotal > 0) ? stepTotal : null,
          pending: trackingPending,
          metrics,
        }
      : NO_TRACKING,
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
    if (userId !== null) {
      void stopTracking(); // another account was signed in: its sensors go off
      void cancelRestCue(); // and its "rest's up" cue
    }
    userId = forUser;
    const raw = Storage.getItemSync(key());
    data = raw ? { ...EMPTY, ...(JSON.parse(raw) as Persisted) } : EMPTY;
    notice = null;
    resetTracking();
    trackingStore().purgeOlderThan(Date.now() - 48 * 60 * 60 * 1000);
    restoreTracking();
    publish(false);
  }
  if (!data.workout) await adoptServerWorkout();
  if (data.workout && stateOf(data.workout.events) === "active") void beginTracking();
  refreshGuideCues();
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

/** Turn the Apple Health integration on (shows Apple's permission sheet once), then look for a match. */
export async function connectAppleHealth() {
  if (!userId || !appleHealthAvailable()) return;
  if (!(await requestAppleHealth())) return;
  Storage.setItemSync(healthKey(), "on");
  // From now on, workouts recorded by other apps are offered too (no need to start one here).
  startImportDetection(userId);
  healthStatus = "idle";
  publish(false);
  await checkHealthEvidence();
}

let rechecking = false;

/** Watches can take hours to sync: when the app opens, re-check workouts from the last 24 hours. */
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

// Tracking (GPS and steps) -------------------------------------------------------------------------
// Sensors run only while the timer is running. Readings are buffered on the phone (tracking/device.ts)
// and uploaded in batches; the totals here are for the live screen only.

const intervalsNow = (w: LocalWorkout) => activeIntervals(w.events, Date.now());

function resetTracking() {
  gps = "off";
  motion = "off";
  totals = emptyTotals();
  stepTotal = 0;
  trackingPending = false;
  metrics = null;
  score = null;
  healthStatus = "idle";
  attached = null;
}

/** After an app restart: rebuild the live totals from what is buffered on the phone. */
function restoreTracking() {
  const w = data.workout;
  if (!w) return;
  const local = trackingStore();
  totals = summarizeTrack(local.allPoints(w.clientSessionId), intervalsNow(w), w.activity);
  stepTotal = local.stepRows(w.clientSessionId).reduce((sum, r) => sum + r.steps, 0);
  trackingPending = hasPendingTracking(local, w.clientSessionId, intervalsNow(w), Date.now());
}

function refreshStepTotal() {
  const w = data.workout;
  if (!w) return;
  stepTotal = trackingStore().stepRows(w.clientSessionId).reduce((sum, r) => sum + r.steps, 0);
  trackingPending = true;
  publish(false);
}

async function beginTracking() {
  const w = data.workout;
  if (!w || stateOf(w.events) !== "active") return;
  const info = activityInfo(w.activity);
  const id = w.clientSessionId;
  // Ask for motion first, then location, so the two permission prompts never overlap.
  if (info.steps) motion = await startSteps(id, refreshStepTotal);
  if (usesGps(w.activity, w.indoor)) gps = await startLocation(id, w.events[0].at);
  // The athlete may have paused or finished while a permission prompt was open.
  if (data.workout?.clientSessionId !== id || stateOf(data.workout.events) !== "active") await stopTracking();
  publish(false);
  startFlushTimer();
}

async function stopTracking() {
  stopSteps();
  await stopLocation();
}

onTrackPoints((session, points) => {
  const w = data.workout;
  if (!w || w.clientSessionId !== session) return;
  const intervals = intervalsNow(w);
  const speed = maxSpeedFor(w.activity);
  for (const p of points) totals = addPoint(totals, p, intervals, speed);
  trackingPending = true;
  publish(false);
  if (w.guide && stateOf(w.events) === "active" && syncGuide(liveSeconds(w, Date.now()), guideDistance(w))) {
    const g = data.workout?.guide;
    if (g) void cueNow(g.plan.steps, g.marks[g.marks.length - 1].index, miles());
  }
  // Timers don't run reliably with the screen locked, but location updates keep arriving: upload from here too.
  if (Date.now() - lastFlushAt > FLUSH_EVERY_MS) void flushTracking();
});

const FLUSH_EVERY_MS = 30_000;
let lastFlushAt = 0;
let flushing = false;
let flushTimer: ReturnType<typeof setInterval> | null = null;

function startFlushTimer() {
  flushTimer ??= setInterval(() => void flushTracking(), FLUSH_EVERY_MS);
}

function stopFlushTimer() {
  if (flushTimer) clearInterval(flushTimer);
  flushTimer = null;
}

/** Upload buffered measurements; after the finish, read back the server's official metrics. */
async function flushTracking() {
  const w = data.workout;
  const server = w ? data.context.sessions[w.clientSessionId] : null;
  if (!w || !server || flushing) return;
  flushing = true;
  lastFlushAt = Date.now();
  try {
    const id = w.clientSessionId;
    const state = stateOf(w.events);
    if (state === "cancelled") {
      trackingStore().clear(id);
      trackingPending = false;
      return;
    }
    if (activityInfo(w.activity).steps && (await collectSteps(id, intervalsNow(w), Date.now()))) {
      stepTotal = trackingStore().stepRows(id).reduce((sum, r) => sum + r.steps, 0);
    }
    const result = await uploadTracking(trackingStore(), id, server.id, intervalsNow(w), Date.now(), trackingApi);
    if (data.workout?.clientSessionId !== id) return;
    trackingPending = !result.complete;
    // The finish itself must have reached the server before its metrics mean anything.
    if (state === "finished" && result.complete && data.queue.length === 0) {
      metrics = await fetchWorkoutMetrics(server.id).catch(() => metrics);
      score = await fetchWorkoutScore(server.id).catch(() => score);
      if (metrics) stopFlushTimer();
      if (healthStatus === "idle") void checkHealthEvidence();
    }
  } catch {
    // Unexpected failure: keep the measurements and try again on the next round.
  } finally {
    flushing = false;
    publish(false);
  }
}

async function adoptServerWorkout() {
  try {
    const open = await fetchOpenWorkout();
    if (!open || data.workout) return;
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

/**
 * Starts the timer now. A strength workout can bring the plan the person chose (nothing in it is done
 * yet); other activities can bring a guided plan, which starts at its first step.
 */
export function startWorkout(
  activity: Activity,
  plan: Plan | null = null,
  guidePlan: GuidePlan | null = null,
  options: { indoor?: boolean; paceGoalS?: number | null; variant?: WorkoutVariant } = {},
): boolean {
  if (data.workout && !["finished", "cancelled"].includes(stateOf(data.workout.events))) return false;
  const id = Crypto.randomUUID();
  const at = Date.now();
  notice = null;
  resetTracking();
  const fresh = plan ? { ...plan, items: plan.items.map((i) => ({ ...i, sets: i.sets.map((s) => ({ ...s, doneId: null })) })) } : null;
  const guide = guidePlan && guidePlan.steps.length > 0 ? { plan: guidePlan, marks: [{ index: 0, sec: 0, m: 0 }] } : null;
  const indoor = options.indoor && PLACES[activity] ? true : undefined;
  data = {
    ...data,
    workout: {
      clientSessionId: id, activity, events: [{ id, kind: "start", at }], sets: [], plan: fresh, guide, indoor,
      paceGoalS: options.paceGoalS ?? null, variant: options.variant,
    },
  };
  enqueue({ type: "start", id, clientSessionId: id, activity, at, ...(options.variant ? { variant: options.variant } : {}) });
  void beginTracking();
  refreshGuideCues();
  return true;
}

export function transitionWorkout(kind: Exclude<EventKind, "start">) {
  const w = data.workout;
  if (!w || !canApply(w.events, kind)) return;
  const event: LocalEvent = { id: Crypto.randomUUID(), kind, at: nextEventTime(w.events, Date.now()) };
  // A pause, finish or discard ends the gym rest timer.
  data = { ...data, workout: { ...w, events: [...w.events, event], rest: kind === "resume" ? (w.rest ?? null) : null } };
  enqueue({ type: "transition", id: event.id, clientSessionId: w.clientSessionId, kind, at: event.at });
  // Sensors follow the timer: off while paused and after the end.
  if (kind === "resume") void beginTracking();
  else void stopTracking().then(flushTracking);
  refreshGuideCues(); // scheduled again on resume; cancelled on pause, finish and discard
  refreshRestCue();
}

// Guided plan --------------------------------------------------------------------------------------
// Steps move on from the workout timer (active seconds) and phone GPS distance. Called every second by
// the live screen; when the app was in the background it catches up on return. Saved on the phone.

/** Moves past completed steps. Returns true when the step changed (for a haptic). */
export function syncGuide(activeSec: number, distM: number | null): boolean {
  const w = data.workout;
  if (!isOpen(w) || !w.guide) return false;
  const marks = advance(w.guide.plan.steps, w.guide.marks, activeSec, distM);
  if (marks.length === w.guide.marks.length) return false;
  data = { ...data, workout: { ...w, guide: { ...w.guide, marks } } };
  publish();
  refreshGuideCues();
  return true;
}

/** The current step is done now (Next). */
export function nextGuideStep(activeSec: number, distM: number | null) {
  const w = data.workout;
  if (!isOpen(w) || !w.guide) return;
  data = { ...data, workout: { ...w, guide: { ...w.guide, marks: skip(w.guide.marks, w.guide.plan.steps, activeSec, distM) } } };
  publish();
  refreshGuideCues();
}

/** Edits the steps still ahead during the workout (the steps already reached stay as they were). */
export function updateGuide(fn: (plan: GuidePlan, reached: number) => GuidePlan) {
  const w = data.workout;
  if (!isOpen(w) || !w.guide) return;
  const reached = w.guide.marks[w.guide.marks.length - 1].index + 1;
  data = { ...data, workout: { ...w, guide: { ...w.guide, plan: fn(w.guide.plan, reached) } } };
  publish();
  refreshGuideCues();
}

const miles = () => prefersMiles();

/** GPS distance for moving through steps: only when this phone's GPS is measuring this workout. */
function guideDistance(w: LocalWorkout): number | null {
  return usesGps(w.activity, w.indoor) && (gps === "on" || totals.goodPoints > 0) ? totals.distanceM : null;
}

/**
 * Lock-screen cues follow the workout: scheduled from where it is now while it runs, cancelled when it
 * is paused, finished or discarded. Called after every change to the timer, the plan or its position.
 */
export function refreshGuideCues() {
  const w = data.workout;
  if (!w?.guide || stateOf(w.events) !== "active") {
    void cancelCues();
    return;
  }
  void scheduleCues(w.guide.plan.steps, w.guide.marks, liveSeconds(w, Date.now()), guideDistance(w), miles());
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
    void cancelRestCue();
    return;
  }
  const left = restLeft(rest, Date.now());
  const plan = currentPlan(w);
  const next = plan.items.flatMap((i) => i.sets.filter((s) => !s.doneId).map((s) => ({ i, k: i.sets.indexOf(s) })))[0];
  const body = next ? `Next: ${next.i.name}, set ${next.k + 1} of ${next.i.sets.length}` : "Every planned set is done.";
  void scheduleRestCue(left, "Rest's up", body);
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

const isOpen = (w: LocalWorkout | null): w is LocalWorkout => w !== null && ["active", "paused"].includes(stateOf(w.events));

/** The open workout's plan, with any sets logged outside it (recovered from the server) added in. */
export const currentPlan = (w: LocalWorkout) => planOf(w.plan, w.sets.map((s) => ({ ...s, durationS: s.durationS ?? null })));

/** Saves an edit to the plan (add, remove, swap, reorder, change planned numbers). Logs nothing. */
export function updatePlan(fn: (plan: Plan) => Plan) {
  const w = data.workout;
  if (!isOpen(w)) return;
  data = { ...data, workout: { ...w, plan: fn(currentPlan(w)) } };
  publish();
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
  data = { ...data, workout: { ...w, sets: [...w.sets, logged], plan: markDone(plan, itemId, setId, logged.id), rest } };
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
export function editSet(itemId: string, setId: string, patch: Partial<Pick<PlanSet, "reps" | "seconds" | "weightKg">>): string | null {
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
  if (!w || data.queue.length > 0 || trackingPending || !["finished", "cancelled"].includes(stateOf(w.events))) return;
  trackingStore().clear(w.clientSessionId); // the route now lives only on the server, visible to its owner
  stopFlushTimer();
  void cancelCues();
  void cancelRestCue();
  resetTracking();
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
    const finished = data.workout !== null && stateOf(data.workout.events) === "finished";
    if (trackingPending || (finished && metrics === null)) void flushTracking();
    return;
  }
  syncing = true;
  publish(false);
  const sent = data.queue;
  try {
    const result = await drain(sent, data.context, createTransport(deviceId()));
    // Keep commands added while we were sending.
    data = { ...data, queue: [...result.remaining, ...data.queue.slice(sent.length)], context: result.context };
    if (sent.some((c) => c.type === "log_set" || c.type === "delete_set" || c.type === "update_set" || c.type === "transition")) liftsChanged();
    if (result.rejected.length > 0) {
      const code = result.rejected[0].code;
      notice = MESSAGES[code] ?? "Some changes couldn't be saved.";
      if (code === "active_workout_exists" || code === "workout_not_found") {
        // Our local workout never existed on the server: replace it with the server's truth.
        await stopTracking();
        if (data.workout) trackingStore().clear(data.workout.clientSessionId);
        resetTracking();
        data = { ...EMPTY, context: data.context };
        await adoptServerWorkout();
        if (data.workout && stateOf(data.workout.events) === "active") void beginTracking();
      } else {
        await reloadEventsFromServer();
      }
    }
  } finally {
    syncing = false;
    publish();
  }
  if (data.queue.length > 0) scheduleRetry();
  else void flushTracking();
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
