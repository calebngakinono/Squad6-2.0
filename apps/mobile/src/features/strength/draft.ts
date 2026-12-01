import { useSyncExternalStore } from "react";
import type { Plan } from "./plan";

// The plan being looked at before the workout starts (the timer isn't running yet). In memory only:
// it becomes the workout's plan, saved on the phone, the moment the person taps Start.

export type Draft = { plan: Plan; routineId: string | null };

let draft: Draft | null = null;
const listeners = new Set<() => void>();

export function setDraft(next: Draft | null) {
  draft = next;
  listeners.forEach((fn) => fn());
}

export function updateDraft(fn: (plan: Plan) => Plan) {
  if (draft) setDraft({ ...draft, plan: fn(draft.plan) });
}

export const useDraft = () =>
  useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => {
        listeners.delete(fn);
      };
    },
    () => draft,
  );
