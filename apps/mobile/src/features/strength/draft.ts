import { useSyncExternalStore } from "react";
import type { Plan } from "./plan";

// Plans being changed before their workout starts (the timer isn't running yet). In memory only: one becomes the
// workout's plan, saved on the phone, the moment the person taps Start.
//
// A session of the program keeps its changes until a workout starts or the setup changes, wherever it is started from.
// Everything else (a routine, a past workout again, picked exercises) is a one-off, replaced by the next one.

export type Draft = {
  plan: Plan;
  routineId: string | null;
  /** The session of the program this changes (`sessionKey`); none for a one-off. */
  session?: string;
  /** That session as the program made it, to tell whether anything changed. */
  original?: Plan;
};

/** Which session of the program: its place in the week, or a focus picked for today only. */
export const sessionKey = (id: string, place?: number) => (place === undefined ? `today:${id}` : `${place}:${id}`);

export type Drafts = Readonly<Record<string, Draft>>;
const ONE_OFF = "one-off";
let drafts: Drafts = {};
let open: string | null = null;
const listeners = new Set<() => void>();
const changed = () => listeners.forEach((fn) => fn());

/** Opens a plan to change. */
export function setDraft(next: Draft) {
  open = next.session ?? ONE_OFF;
  drafts = { ...drafts, [open]: next };
  changed();
}

/** Opens a session of the program to change: with the changes it already has, or as the program made it. */
export function openSession(session: string, plan: Plan) {
  const had = drafts[session];
  setDraft(isChanged(had) ? had : { plan, routineId: null, session, original: plan });
}

export function updateDraft(fn: (plan: Plan) => Plan) {
  const now = open === null ? undefined : drafts[open];
  if (now) setDraft({ ...now, plan: fn(now.plan) });
}

/** Back to the session as the program made it. */
export function dropDraft(session: string) {
  if (!drafts[session]) return;
  drafts = Object.fromEntries(Object.entries(drafts).filter(([key]) => key !== session));
  if (open === session) open = null;
  changed();
}

/** A workout started, or the program is a different one now: nothing changed before still applies. */
export function clearDrafts() {
  drafts = {};
  open = null;
  changed();
}

const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
};

/** The plan being changed: what the exercise picker, the exercise screen and Reorder work on. */
export const useDraft = (): Draft | null => useSyncExternalStore(subscribe, () => (open === null ? null : (drafts[open] ?? null)));

/** The changed sessions of the program, by `sessionKey`. */
export const useDrafts = (): Drafts => useSyncExternalStore(subscribe, () => drafts);

export const isChanged = (d: Draft | undefined): boolean => !!d && d.plan !== d.original;

/** A session with its changes, or undefined without any: one that was only opened still follows the program. */
export const changedPlan = (all: Drafts, session: string): Plan | undefined => (isChanged(all[session]) ? all[session].plan : undefined);

/** Whether the plan being changed is a session of the program as the program makes it, so a change to the program shows in it. */
export function followsProgram(): boolean {
  const now = open === null ? undefined : drafts[open];
  return !!now?.session && !isChanged(now);
}
