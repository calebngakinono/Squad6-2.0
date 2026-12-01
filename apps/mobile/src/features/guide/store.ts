import * as Crypto from "expo-crypto";
import Storage from "expo-sqlite/kv-store";
import { useSyncExternalStore } from "react";
import type { Activity } from "@/features/workout/machine";
import type { GuidePlan } from "./model";

// What the planner remembers for one account, on this phone: the last plan started per activity, saved
// plans, and the settings last used for each template (so "Intervals" opens the way you like it).
// Also the plan being looked at before starting (the draft), which is in memory only.

export type SavedPlan = { id: string; name: string; plan: GuidePlan; savedAt: number };
type Memory = { last: Partial<Record<Activity, GuidePlan>>; saved: SavedPlan[]; settings: Record<string, { values: Record<string, number>; moves: string[] | null }> };
type State = { userId: string | null; memory: Memory; draft: { plan: GuidePlan; savedId: string | null } | null };

const EMPTY: Memory = { last: {}, saved: [], settings: {} };
let state: State = { userId: null, memory: EMPTY, draft: null };
const listeners = new Set<() => void>();
const emit = (next: Partial<State>) => {
  state = { ...state, ...next };
  listeners.forEach((fn) => fn());
};

const key = (uid: string) => `squadsix.guide.v1.${uid}`;

function load(userId: string) {
  if (state.userId === userId) return;
  let memory = EMPTY;
  try {
    const raw = Storage.getItemSync(key(userId));
    if (raw) memory = { ...EMPTY, ...(JSON.parse(raw) as Partial<Memory>) };
  } catch {
    memory = EMPTY;
  }
  // Called while rendering: set without notifying (the caller reads it right after).
  state = { userId, memory, draft: null };
}

function save(memory: Memory) {
  if (!state.userId) return;
  Storage.setItemSync(key(state.userId), JSON.stringify(memory));
  emit({ memory });
}

const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
};

export function useGuideMemory(userId: string) {
  load(userId);
  return useSyncExternalStore(subscribe, () => state);
}

export function setGuideDraft(draft: State["draft"]) {
  emit({ draft });
}

export function updateGuideDraft(fn: (plan: GuidePlan) => GuidePlan) {
  if (state.draft) emit({ draft: { ...state.draft, plan: fn(state.draft.plan) } });
}

/** Called when a planned workout starts: it becomes "last", and a template's settings are kept. */
export function rememberStarted(plan: GuidePlan) {
  const m = state.memory;
  const settings = plan.templateId && plan.values ? { ...m.settings, [plan.templateId]: { values: plan.values, moves: plan.moves } } : m.settings;
  save({ ...m, last: { ...m.last, [plan.activity]: plan }, settings });
}

const MAX_SAVED = 40;

export function savePlan(name: string, plan: GuidePlan): SavedPlan {
  const clean = name.trim().slice(0, 60) || plan.title;
  const m = state.memory;
  const existing = m.saved.find((s) => s.plan.activity === plan.activity && s.name.toLowerCase() === clean.toLowerCase());
  const saved: SavedPlan = { id: existing?.id ?? Crypto.randomUUID(), name: clean, plan: { ...plan, title: clean }, savedAt: Date.now() };
  save({ ...m, saved: [saved, ...m.saved.filter((s) => s.id !== saved.id)].slice(0, MAX_SAVED) });
  return saved;
}

export function deletePlan(id: string) {
  save({ ...state.memory, saved: state.memory.saved.filter((s) => s.id !== id) });
}

export const newGuideId = () => Crypto.randomUUID();
